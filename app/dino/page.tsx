'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/button'

// ゲーム定数（仮想座標系: 400x225）
const GAME_WIDTH = 400
const GAME_HEIGHT = 225
const GROUND_Y = 150 // 地面の高さ（上から）
const PLAYER_WIDTH = 44
const PLAYER_HEIGHT = 44
const PLAYER_X = 50
const GRAVITY = 0.65
const JUMP_VELOCITY = -11.4 // ジャンプ高さを3分の2に調整（元の約2/3）
const OBSTACLE_SPEED = 6
const MIN_SPAWN_INTERVAL = 1200
const MAX_SPAWN_INTERVAL = 2200
const COLLISION_PADDING = 8 // 当たり判定の余裕（厳密すぎないように）

type GameState = 'start' | 'playing' | 'gameOver'

type ObstacleType = 'small' | 'medium' | 'large'

const OBSTACLE_SIZES: Record<ObstacleType, { width: number; height: number }> = {
  small: { width: 28, height: 32 },
  medium: { width: 40, height: 48 },
  large: { width: 52, height: 60 }
}

interface Obstacle {
  id: number
  x: number
  type: ObstacleType
}

export default function RetroRunnerGame() {
  const [gameState, setGameState] = useState<GameState>('start')
  const [score, setScore] = useState(0)
  const [hiScore, setHiScore] = useState(0)
  const [obstacles, setObstacles] = useState<Obstacle[]>([])

  const gameLoopRef = useRef<number>()
  const lastFrameTimeRef = useRef<number>(0)
  const playerYRef = useRef(0)
  const playerVelocityRef = useRef(0)
  const nextSpawnTimeRef = useRef(0)
  const obstacleIdRef = useRef(0)
  const gameStateRef = useRef(gameState)
  const scoreRef = useRef(0)
  const touchHandledRef = useRef(false)

  gameStateRef.current = gameState
  scoreRef.current = score

  const startGame = useCallback(() => {
    gameStateRef.current = 'playing'
    setGameState('playing')
    setScore(0)
    setObstacles([])
    playerYRef.current = 0
    playerVelocityRef.current = 0
    nextSpawnTimeRef.current = performance.now() + 800
  }, [])

  const jump = useCallback(() => {
    if (gameStateRef.current === 'playing' && playerYRef.current <= 0) {
      playerVelocityRef.current = JUMP_VELOCITY
    }
  }, [])

  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault()
        if (gameStateRef.current === 'start' || gameStateRef.current === 'gameOver') {
          startGame()
        } else if (gameStateRef.current === 'playing') {
          jump()
        }
      }
    }
    window.addEventListener('keydown', handleKeyPress)
    return () => window.removeEventListener('keydown', handleKeyPress)
  }, [startGame, jump])

  useEffect(() => {
    if (gameState !== 'playing') return

    const loop = (timestamp: number) => {
      if (gameStateRef.current !== 'playing') return

      const deltaTime = Math.min((timestamp - lastFrameTimeRef.current) / 16, 3)
      lastFrameTimeRef.current = timestamp

      // 物理演算（プレイヤー）
      playerVelocityRef.current += GRAVITY * deltaTime
      playerYRef.current += playerVelocityRef.current * deltaTime

      if (playerYRef.current >= 0) {
        playerYRef.current = 0
        playerVelocityRef.current = 0
      }

      // 障害物の生成
      if (timestamp >= nextSpawnTimeRef.current) {
        const interval = MIN_SPAWN_INTERVAL + Math.random() * (MAX_SPAWN_INTERVAL - MIN_SPAWN_INTERVAL)
        nextSpawnTimeRef.current = timestamp + interval
        obstacleIdRef.current += 1
        const types: ObstacleType[] = ['small', 'medium', 'large']
        const type = types[Math.floor(Math.random() * types.length)]
        setObstacles(prev => [...prev, { id: obstacleIdRef.current, x: GAME_WIDTH, type }])
      }

      // 障害物の更新と当たり判定
      setObstacles(prev => {
        const updated = prev.map(obs => ({
          ...obs,
          x: obs.x - OBSTACLE_SPEED * deltaTime
        })).filter(obs => obs.x > -OBSTACLE_SIZES[obs.type].width - 20)

        const playerBottom = GROUND_Y + playerYRef.current
        const playerTop = playerBottom - PLAYER_HEIGHT
        const playerLeft = PLAYER_X + COLLISION_PADDING
        const playerRight = PLAYER_X + PLAYER_WIDTH - COLLISION_PADDING

        for (const obs of updated) {
          const { width: obsWidth, height: obsHeight } = OBSTACLE_SIZES[obs.type]
          const obsLeft = obs.x + COLLISION_PADDING
          const obsRight = obs.x + obsWidth - COLLISION_PADDING
          const obsTop = GROUND_Y - obsHeight
          const obsBottom = GROUND_Y

          const overlapX = playerLeft < obsRight && playerRight > obsLeft
          const overlapY = playerTop < obsBottom && playerBottom > obsTop

          if (overlapX && overlapY) {
            gameStateRef.current = 'gameOver'
            setGameState('gameOver')
            setHiScore(h => Math.max(h, scoreRef.current))
            return []
          }
        }

        return updated
      })

      setScore(s => s + 1)
      gameLoopRef.current = requestAnimationFrame(loop)
    }

    lastFrameTimeRef.current = performance.now()
    gameLoopRef.current = requestAnimationFrame(loop)

    return () => {
      if (gameLoopRef.current) {
        cancelAnimationFrame(gameLoopRef.current)
      }
    }
  }, [gameState])

  const playerBottomPercent = ((GAME_HEIGHT - GROUND_Y - playerYRef.current) / GAME_HEIGHT) * 100

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-b from-[#F5E6D3] to-[#E8D4B8]">
      <div className="w-full max-w-5xl">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="relative aspect-video bg-gradient-to-b from-[#FFE9D0] to-[#FFD7B5] rounded-2xl shadow-2xl border-8 border-[#8B7355] overflow-hidden cursor-pointer"
          onClick={(e) => {
            if (touchHandledRef.current) {
              touchHandledRef.current = false
              return
            }
            if (gameState === 'playing') jump()
            else if (gameState === 'start' || gameState === 'gameOver') startGame()
          }}
          onTouchStart={(e) => {
            touchHandledRef.current = true
            if (gameState === 'playing') jump()
            else if (gameState === 'start' || gameState === 'gameOver') startGame()
          }}
        >
          <div className="absolute top-4 right-4 z-20 text-right font-mono">
            <div className="text-[#5D4E37] text-sm font-bold">SCORE</div>
            <div className="text-[#3D2E1F] text-2xl font-bold">{Math.floor(score / 10)}</div>
            <div className="text-[#5D4E37] text-sm font-bold mt-2">HI-SCORE</div>
            <div className="text-[#3D2E1F] text-xl font-bold">{Math.floor(hiScore / 10)}</div>
          </div>

          <motion.div
            className="absolute inset-0 pointer-events-none"
            animate={gameState === 'playing' ? { x: [0, -100] } : {}}
            transition={{ repeat: Infinity, duration: 20, ease: 'linear' }}
          >
            {[...Array(8)].map((_, i) => (
              <motion.div
                key={i}
                className="absolute w-16 h-10 bg-white/40 rounded-full"
                style={{
                  top: `${10 + (i % 3) * 15}%`,
                  left: `${(i * 25) % 125}%`,
                  filter: 'blur(2px)'
                }}
              />
            ))}
          </motion.div>

          <div className="absolute bottom-0 left-0 right-0 h-1/3 bg-gradient-to-b from-[#B8E6B8] to-[#90C890]">
            <motion.div
              className="absolute inset-0 flex items-end"
              animate={gameState === 'playing' ? { x: [0, -100] } : {}}
              transition={{ repeat: Infinity, duration: 3, ease: 'linear' }}
            >
              {[...Array(20)].map((_, i) => (
                <div
                  key={i}
                  className="w-12 h-1 bg-[#7AB87A] mx-2"
                  style={{ marginBottom: '20px' }}
                />
              ))}
            </motion.div>
            <div className="absolute bottom-0 left-0 right-0 h-2 bg-[#5D8A5D]" />
          </div>

          <div
            className="absolute left-[12.5%] z-10 transition-none"
            style={{ bottom: `${playerBottomPercent}%` }}
          >
            <motion.div
              animate={gameState === 'playing' ? { rotate: [0, 5, 0, -5, 0] } : {}}
              transition={{ repeat: Infinity, duration: 0.5 }}
            >
              <PlayerDinosaur />
            </motion.div>
          </div>

          {obstacles.map(obstacle => (
            <ObstacleDisplay
              key={obstacle.id}
              x={obstacle.x}
              gameWidth={GAME_WIDTH}
              type={obstacle.type}
            />
          ))}

          <AnimatePresence>
            {gameState === 'start' && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 flex flex-col items-center justify-center bg-[#FFE9D0]/80 backdrop-blur-sm z-30"
              >
                <motion.h1
                  className="text-6xl font-bold text-[#3D2E1F] mb-8 drop-shadow-lg"
                  animate={{ scale: [1, 1.05, 1] }}
                  transition={{ repeat: Infinity, duration: 2 }}
                >
                  Retro Runner
                </motion.h1>
                <motion.p
                  className="text-2xl text-[#5D4E37] font-semibold"
                  animate={{ opacity: [1, 0.5, 1] }}
                  transition={{ repeat: Infinity, duration: 1.5 }}
                >
                  Press Space to Jump
                </motion.p>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {gameState === 'gameOver' && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 flex flex-col items-center justify-center bg-[#3D2E1F]/70 backdrop-blur-sm z-30"
              >
                <motion.h2
                  initial={{ scale: 0.5, y: -50 }}
                  animate={{ scale: 1, y: 0 }}
                  className="text-5xl font-bold text-[#FFD7B5] mb-4 drop-shadow-lg"
                >
                  Game Over
                </motion.h2>
                <p className="text-2xl text-[#FFE9D0] mb-2">
                  スコア: {Math.floor(score / 10)}
                </p>
                <p className="text-xl text-[#E8D4B8] mb-8">
                  ハイスコア: {Math.floor(hiScore / 10)}
                </p>
                <Button
                  onClick={(e) => { e.stopPropagation(); startGame(); }}
                  className="bg-[#FF6B6B] hover:bg-[#FF5252] text-white text-xl px-8 py-6 rounded-xl font-bold shadow-lg"
                >
                  リトライ
                </Button>
                <p className="text-sm text-[#E8D4B8] mt-4">
                  またはSpaceキーを押してください
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        <div className="mt-6 text-center text-[#5D4E37]">
          <p className="text-lg font-semibold">
            スペースキーまたは画面クリックでジャンプ！
          </p>
        </div>
      </div>
    </div>
  )
}

function PlayerDinosaur() {
  return (
    <svg width="56" height="56" viewBox="0 0 48 48" fill="none" className="drop-shadow-lg">
      <ellipse cx="28" cy="28" rx="14" ry="12" fill="#7CB342" stroke="#5D8A2E" strokeWidth="2" />
      <ellipse cx="12" cy="32" rx="8" ry="6" fill="#8BC34A" stroke="#5D8A2E" strokeWidth="1.5" />
      <path d="M8 28 Q4 24 6 20 Q8 18 10 20" fill="#7CB342" stroke="#5D8A2E" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="34" cy="24" r="4" fill="#FFF" stroke="#5D8A2E" strokeWidth="1" />
      <circle cx="35" cy="23" r="1.5" fill="#333" />
      <path d="M38 22 L42 20" stroke="#5D8A2E" strokeWidth="2" strokeLinecap="round" />
      <rect x="20" y="36" width="4" height="6" rx="2" fill="#8BC34A" />
      <rect x="28" y="36" width="4" height="6" rx="2" fill="#8BC34A" />
    </svg>
  )
}

function ObstacleDisplay({ x, gameWidth, type }: { x: number; gameWidth: number; type: ObstacleType }) {
  const leftPercent = (x / gameWidth) * 100
  return (
    <div
      className="absolute bottom-[33.33%] z-10 transition-none"
      style={{ left: `${leftPercent}%` }}
    >
      {type === 'small' && <ObstacleDinoSmall />}
      {type === 'medium' && <ObstacleDinoMedium />}
      {type === 'large' && <ObstacleDinoLarge />}
    </div>
  )
}

function ObstacleDinoSmall() {
  return (
    <svg width="28" height="32" viewBox="0 0 32 36" fill="none" className="drop-shadow-md">
      <ellipse cx="18" cy="22" rx="10" ry="8" fill="#E57373" stroke="#C62828" strokeWidth="1.5" />
      <ellipse cx="6" cy="24" rx="6" ry="5" fill="#FF8A80" stroke="#C62828" strokeWidth="1" />
      <circle cx="22" cy="18" r="3" fill="#FFF" stroke="#C62828" strokeWidth="0.5" />
      <circle cx="23" cy="17" r="1" fill="#333" />
      <path d="M26 16 L29 14" stroke="#C62828" strokeWidth="1" strokeLinecap="round" />
      <rect x="14" y="28" width="3" height="4" rx="1" fill="#FF8A80" />
      <rect x="20" y="28" width="3" height="4" rx="1" fill="#FF8A80" />
    </svg>
  )
}

function ObstacleDinoMedium() {
  return (
    <svg width="40" height="48" viewBox="0 0 36 44" fill="none" className="drop-shadow-md">
      <ellipse cx="20" cy="26" rx="12" ry="10" fill="#64B5F6" stroke="#1565C0" strokeWidth="1.5" />
      <ellipse cx="6" cy="28" rx="7" ry="6" fill="#90CAF9" stroke="#1565C0" strokeWidth="1" />
      <path d="M4 24 Q0 20 2 16 Q4 14 6 16" fill="#64B5F6" stroke="#1565C0" strokeWidth="1" strokeLinecap="round" />
      <circle cx="24" cy="22" r="3.5" fill="#FFF" stroke="#1565C0" strokeWidth="0.5" />
      <circle cx="25" cy="21" r="1.2" fill="#333" />
      <path d="M28 20 L32 18" stroke="#1565C0" strokeWidth="1.2" strokeLinecap="round" />
      <rect x="14" y="34" width="4" height="6" rx="2" fill="#90CAF9" />
      <rect x="22" y="34" width="4" height="6" rx="2" fill="#90CAF9" />
    </svg>
  )
}

function ObstacleDinoLarge() {
  return (
    <svg width="52" height="60" viewBox="0 0 40 48" fill="none" className="drop-shadow-md">
      <ellipse cx="22" cy="30" rx="14" ry="12" fill="#BA68C8" stroke="#7B1FA2" strokeWidth="2" />
      <ellipse cx="6" cy="32" rx="9" ry="7" fill="#CE93D8" stroke="#7B1FA2" strokeWidth="1.5" />
      <path d="M2 26 Q-2 22 0 17 Q2 15 5 18" fill="#BA68C8" stroke="#7B1FA2" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="26" cy="24" r="4" fill="#FFF" stroke="#7B1FA2" strokeWidth="1" />
      <circle cx="27" cy="23" r="1.5" fill="#333" />
      <path d="M30 22 L35 19" stroke="#7B1FA2" strokeWidth="1.5" strokeLinecap="round" />
      <rect x="14" y="38" width="5" height="8" rx="2" fill="#CE93D8" />
      <rect x="22" y="38" width="5" height="8" rx="2" fill="#CE93D8" />
    </svg>
  )
}
