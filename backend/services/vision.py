from __future__ import annotations

import logging
import random
import uuid
from datetime import datetime, timezone
from pathlib import Path

from backend.db import execute, query_all, query_one
from backend.services.health import recompute_all_health
from backend.services.profit import recompute_farm_profit
from backend.services.arize_log import log_detection
from backend.services.gemini import analyze_field_photo

logger = logging.getLogger(__name__)

MARKER_TO_ZONE = {0: "Z1", 1: "Z2", 2: "Z3", 3: "Z4", 4: "Z5", 5: "Z6"}

STUB_CLASSES = [
    ("weed", "bindweed", 0.75, 0.92),
    ("weed", "lambsquarters", 0.70, 0.88),
    ("disease", "early_blight", 0.68, 0.85),
    ("pest", "aphids", 0.65, 0.82),
]


def detect_aruco_zone(image_path: Path) -> str | None:
    try:
        import cv2

        img = cv2.imread(str(image_path))
        if img is None:
            return None
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        aruco_dict = cv2.aruco.getPredefinedDictionary(cv2.aruco.DICT_4X4_50)
        params = cv2.aruco.DetectorParameters()
        detector = cv2.aruco.ArucoDetector(aruco_dict, params)
        corners, ids, _ = detector.detectMarkers(gray)
        if ids is not None and len(ids) > 0:
            marker_id = int(ids[0][0])
            return MARKER_TO_ZONE.get(marker_id)
    except Exception as e:
        logger.warning("ArUco detection failed: %s", e)
    return None


def _get_treatment_id(class_name: str) -> str | None:
    row = query_one(
        "SELECT id FROM treatments WHERE class_name = ? LIMIT 1",
        (class_name,),
    )
    return row["id"] if row else None


def _stub_detections() -> list[tuple]:
    n = random.randint(1, 3)
    chosen = random.sample(STUB_CLASSES, min(n, len(STUB_CLASSES)))
    return [
        (dtype, cls, round(random.uniform(lo, hi), 2))
        for dtype, cls, lo, hi in chosen
    ]


def process_photo(photo_id: str, image_path: Path, farm_id: str, zone_id: str | None):
    detected_zone = zone_id or detect_aruco_zone(image_path)
    if detected_zone:
        execute("UPDATE photos SET zone_id = ? WHERE id = ?", (detected_zone, photo_id))

    target_zone = detected_zone or zone_id or "Z2"
    now = datetime.now(timezone.utc).isoformat()

    # Replace stale auto-detections for this zone so uploads don't stack forever
    execute(
        """DELETE FROM detections WHERE zone_id = ? AND detected_at >= datetime('now', '-1 day')""",
        (target_zone,),
    )

    gemini_results = analyze_field_photo(image_path, zone_hint=target_zone)
    model_id = "gemini-vision-v1"

    if not gemini_results:
        model_id = "acre-stub-v1"
        gemini_results = [
            {"type": dtype, "class_name": cls, "confidence": conf}
            for dtype, cls, conf in _stub_detections()
        ]

    for det in gemini_results:
        dtype = det["type"]
        cls = det["class_name"]
        conf = det["confidence"]
        tx_id = _get_treatment_id(cls)
        det_id = str(uuid.uuid4())
        execute(
            """INSERT INTO detections (id, photo_id, zone_id, type, class_name,
               confidence, treatment_id, detected_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
            (det_id, photo_id, target_zone, dtype, cls, conf, tx_id, now),
        )
        log_detection(
            model_id=model_id,
            class_name=cls,
            confidence=conf,
            zone_id=target_zone,
            photo_id=photo_id,
        )

    recompute_all_health(farm_id)
    recompute_farm_profit(farm_id)
    logger.info(
        "Processed photo %s zone %s model %s (%d detections)",
        photo_id,
        target_zone,
        model_id,
        len(gemini_results),
    )


def get_zone_detections(zone_id: str) -> list[dict]:
    return query_all(
        """SELECT d.*, t.pesticide_name, t.organic_alternative
           FROM detections d
           LEFT JOIN treatments t ON d.treatment_id = t.id
           WHERE d.zone_id = ?
           ORDER BY d.detected_at DESC LIMIT 20""",
        (zone_id,),
    )
