import { StartScene } from "./scenes/StartScene"
import { MinesweeperGameScene } from "./scenes/MinesweeperGameScene"
import { ResultsScene } from "./scenes/ResultsScene"
import { initPlayFunSDK } from "./utils/RemixUtils"
import GameSettings from "./config/GameSettings"

// Game configuration — 720x1080, Phaser.Scale.FIT scales to viewport
const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.WEBGL,
  width: GameSettings.canvas.width,
  height: GameSettings.canvas.height,
  scale: {
    mode: Phaser.Scale.FIT,
    parent: document.body,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: GameSettings.canvas.width,
    height: GameSettings.canvas.height,
  },
  backgroundColor: "#121212",
  scene: [StartScene, MinesweeperGameScene, ResultsScene],
  physics: {
    default: "arcade",
  },
  fps: {
    target: 60,
  },
  pixelArt: false,
  antialias: true,
  render: {
    preserveDrawingBuffer: true,
  },
}

// Wait for fonts to load before starting the game
async function waitForFonts() {
  try {
    await document.fonts.ready
    await document.fonts.load('400 16px "Joti One"')
  } catch (error) {
    await new Promise(resolve => setTimeout(resolve, 100))
  }
}

async function initializeApp() {
  await waitForFonts()

  const game = new Phaser.Game(config)
  ;(window as any).game = game

  game.events.once("ready", () => {
    initPlayFunSDK('f908e2ac-5760-44c9-a92d-32d11a8c2888')

    // Audio context resumption on user interaction
    let audioUnlocked = false
    const ensureAudioContext = () => {
      if (game.sound.context) {
        if (game.sound.context.state === 'suspended') {
          game.sound.context.resume()
            .then(() => { audioUnlocked = true })
            .catch(() => {})
        } else if (game.sound.context.state === 'running' && !audioUnlocked) {
          audioUnlocked = true
        }
      }
    }

    game.canvas.addEventListener('click', ensureAudioContext, { passive: true })
    game.canvas.addEventListener('touchstart', ensureAudioContext, { passive: false })
    document.addEventListener('keydown', ensureAudioContext, { passive: true })

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) ensureAudioContext()
    })
  })
}

initializeApp().catch((error) => {
  console.error('[PlayFun] Failed to initialize:', error)
})
