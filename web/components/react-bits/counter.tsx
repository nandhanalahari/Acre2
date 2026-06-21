'use client'

import { MotionValue, motion, useSpring, useTransform } from 'motion/react'
import type React from 'react'
import { useEffect } from 'react'

type PlaceValue = number | '.'

interface NumberProps {
  mv: MotionValue<number>
  number: number
  height: number
}

function Number({ mv, number, height }: NumberProps) {
  const y = useTransform(mv, (latest) => {
    const placeValue = latest % 10
    const offset = (10 + number - placeValue) % 10
    let memo = offset * height
    if (offset > 5) {
      memo -= 10 * height
    }
    return memo
  })

  return (
    <motion.span
      className="absolute inset-0 flex items-center justify-center"
      style={{ y }}
    >
      {number}
    </motion.span>
  )
}

function normalizeNearInteger(num: number): number {
  const nearest = Math.round(num)
  const tolerance = 1e-9 * Math.max(1, Math.abs(num))
  return Math.abs(num - nearest) < tolerance ? nearest : num
}

function getValueRoundedToPlace(value: number, place: number): number {
  const scaled = value / place
  return Math.floor(normalizeNearInteger(scaled))
}

interface DigitProps {
  place: PlaceValue
  value: number
  height: number
  digitStyle?: React.CSSProperties
}

function Digit({ place, value, height, digitStyle }: DigitProps) {
  if (place === '.') {
    return (
      <span
        className="relative inline-flex items-center justify-center"
        style={{ height, width: 'fit-content', ...digitStyle }}
      >
        .
      </span>
    )
  }

  const valueRoundedToPlace = getValueRoundedToPlace(value, place)
  const animatedValue = useSpring(valueRoundedToPlace)

  useEffect(() => {
    animatedValue.set(valueRoundedToPlace)
  }, [animatedValue, valueRoundedToPlace])

  return (
    <span
      className="relative inline-flex overflow-hidden tabular-nums"
      style={{ height, position: 'relative', width: '1ch', ...digitStyle }}
    >
      {Array.from({ length: 10 }, (_, i) => (
        <Number key={i} mv={animatedValue} number={i} height={height} />
      ))}
    </span>
  )
}

export interface CounterProps {
  value: number
  fontSize?: number
  padding?: number
  places?: PlaceValue[]
  gap?: number
  className?: string
  textColor?: string
  fontWeight?: React.CSSProperties['fontWeight']
  showGradient?: boolean
}

export function Counter({
  value,
  fontSize = 32,
  padding = 0,
  places = [...value.toString()].map((ch, i, a) => {
    if (ch === '.') return '.'
    const dotIndex = a.indexOf('.')
    const isInteger = dotIndex === -1
    const exponent = isInteger ? a.length - i - 1 : i < dotIndex ? dotIndex - i - 1 : -(i - dotIndex)
    return 10 ** exponent
  }),
  gap = 0,
  className,
  textColor = 'inherit',
  fontWeight = 'inherit',
  showGradient = false,
}: CounterProps) {
  const height = fontSize + padding

  return (
    <span className={`relative inline-block ${className ?? ''}`}>
      <span
        className="inline-flex overflow-hidden leading-none"
        style={{
          fontSize,
          gap,
          color: textColor,
          fontWeight,
          direction: 'ltr',
        }}
      >
        {places.map((place) => (
          <Digit key={String(place)} place={place} value={value} height={height} />
        ))}
      </span>
      {showGradient && (
        <span className="pointer-events-none absolute inset-0 flex flex-col justify-between">
          <span
            className="h-3"
            style={{
              background: 'linear-gradient(to bottom, var(--color-paper, #f3f5ee), transparent)',
            }}
          />
          <span
            className="h-3"
            style={{
              background: 'linear-gradient(to top, var(--color-paper, #f3f5ee), transparent)',
            }}
          />
        </span>
      )}
    </span>
  )
}
