import { useState, useEffect, useCallback } from 'react'

const MAZE_SIZE = 15
const CELL_SIZE = 24

// Maze generation using recursive backtracking
const generateMaze = (size) => {
  // Initialize maze with all walls
  const maze = Array(size).fill().map(() => Array(size).fill(1))
  
  // Directions: up, right, down, left
  const directions = [[-2, 0], [0, 2], [2, 0], [0, -2]]
  
  // Stack for backtracking
  const stack = []
  
  // Start from (1,1)
  const startX = 1
  const startY = 1
  maze[startY][startX] = 0
  stack.push([startX, startY])
  
  while (stack.length > 0) {
    const [currentX, currentY] = stack[stack.length - 1]
    
    // Get unvisited neighbors
    const neighbors = []
    
    for (const [dx, dy] of directions) {
      const newX = currentX + dx
      const newY = currentY + dy
      
      if (newX > 0 && newX < size - 1 && newY > 0 && newY < size - 1 && maze[newY][newX] === 1) {
        neighbors.push([newX, newY, currentX + dx / 2, currentY + dy / 2])
      }
    }
    
    if (neighbors.length > 0) {
      // Choose random neighbor
      const [nextX, nextY, wallX, wallY] = neighbors[Math.floor(Math.random() * neighbors.length)]
      
      // Remove wall between current and next cell
      maze[wallY][wallX] = 0
      maze[nextY][nextX] = 0
      
      stack.push([nextX, nextY])
    } else {
      stack.pop()
    }
  }
  
  // Ensure start and end are open
  maze[1][1] = 0 // Start
  maze[size - 2][size - 2] = 0 // End
  
  return maze
}

function App() {
  const [gameStarted, setGameStarted] = useState(false)
  const [maze, setMaze] = useState([])
  const [playerPosition, setPlayerPosition] = useState({ x: 1, y: 1 })
  const [gameWon, setGameWon] = useState(false)
  const [moves, setMoves] = useState(0)
  const [timeElapsed, setTimeElapsed] = useState(0)
  const [gameActive, setGameActive] = useState(false)
  const [bestTime, setBestTime] = useState(null)
  const [bestMoves, setBestMoves] = useState(null)
  const [difficulty, setDifficulty] = useState('medium')
  const [showSolution, setShowSolution] = useState(false)
  const [solutionPath, setSolutionPath] = useState([])

  // Difficulty settings
  const difficultySettings = {
    easy: { size: 11, name: 'Easy (11×11)' },
    medium: { size: 15, name: 'Medium (15×15)' },
    hard: { size: 19, name: 'Hard (19×19)' }
  }

  // Find solution path using BFS
  const findSolution = useCallback((mazeGrid) => {
    const size = mazeGrid.length
    const queue = [[1, 1, []]]
    const visited = new Set()
    visited.add('1,1')
    
    while (queue.length > 0) {
      const [x, y, path] = queue.shift()
      
      if (x === size - 2 && y === size - 2) {
        return [...path, { x, y }]
      }
      
      const directions = [[0, 1], [1, 0], [0, -1], [-1, 0]]
      
      for (const [dx, dy] of directions) {
        const newX = x + dx
        const newY = y + dy
        const key = `${newX},${newY}`
        
        if (
          newX >= 0 && newX < size &&
          newY >= 0 && newY < size &&
          mazeGrid[newY][newX] === 0 &&
          !visited.has(key)
        ) {
          visited.add(key)
          queue.push([newX, newY, [...path, { x, y }]])
        }
      }
    }
    
    return []
  }, [])

  // Generate new maze
  const generateNewMaze = useCallback(() => {
    const size = difficultySettings[difficulty].size
    const newMaze = generateMaze(size)
    setMaze(newMaze)
    setPlayerPosition({ x: 1, y: 1 })
    setMoves(0)
    setTimeElapsed(0)
    setGameWon(false)
    setShowSolution(false)
    
    // Find solution path
    const solution = findSolution(newMaze)
    setSolutionPath(solution)
  }, [difficulty, findSolution])

  // Start game
  const startGame = () => {
    generateNewMaze()
    setGameStarted(true)
    setGameActive(true)
  }

  // Move player
  const movePlayer = useCallback((direction) => {
    if (!gameActive || gameWon) return

    const { x, y } = playerPosition
    let newX = x
    let newY = y

    switch (direction) {
      case 'up':
        newY = y - 1
        break
      case 'down':
        newY = y + 1
        break
      case 'left':
        newX = x - 1
        break
      case 'right':
        newX = x + 1
        break
    }

    // Check bounds and walls
    if (
      newX >= 0 && newX < maze.length &&
      newY >= 0 && newY < maze.length &&
      maze[newY][newX] === 0
    ) {
      setPlayerPosition({ x: newX, y: newY })
      setMoves(prev => prev + 1)

      // Check win condition
      if (newX === maze.length - 2 && newY === maze.length - 2) {
        setGameWon(true)
        setGameActive(false)
        
        // Update best scores
        if (!bestTime || timeElapsed < bestTime) {
          setBestTime(timeElapsed)
        }
        if (!bestMoves || moves + 1 < bestMoves) {
          setBestMoves(moves + 1)
        }
      }
    }
  }, [gameActive, gameWon, playerPosition, maze, moves, timeElapsed, bestTime, bestMoves])

  // Handle keyboard input
  const handleKeyPress = useCallback((e) => {
    switch (e.key) {
      case 'ArrowUp':
      case 'w':
      case 'W':
        e.preventDefault()
        movePlayer('up')
        break
      case 'ArrowDown':
      case 's':
      case 'S':
        e.preventDefault()
        movePlayer('down')
        break
      case 'ArrowLeft':
      case 'a':
      case 'A':
        e.preventDefault()
        movePlayer('left')
        break
      case 'ArrowRight':
      case 'd':
      case 'D':
        e.preventDefault()
        movePlayer('right')
        break
    }
  }, [movePlayer])

  // Timer effect
  useEffect(() => {
    let timer
    if (gameActive && !gameWon) {
      timer = setInterval(() => {
        setTimeElapsed(prev => prev + 1)
      }, 1000)
    }
    return () => clearInterval(timer)
  }, [gameActive, gameWon])

  // Keyboard event listener
  useEffect(() => {
    window.addEventListener('keydown', handleKeyPress)
    return () => window.removeEventListener('keydown', handleKeyPress)
  }, [handleKeyPress])

  // Restart game
  const restartGame = () => {
    setGameStarted(false)
    setGameActive(false)
    setGameWon(false)
    setMoves(0)
    setTimeElapsed(0)
    setShowSolution(false)
  }

  // Format time
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  // Toggle solution
  const toggleSolution = () => {
    setShowSolution(!showSolution)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-500 to-blue-600 flex flex-col items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-2xl w-full">
        {/* Header */}
        <div className="text-center mb-4">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">🧩 Maze Game</h1>
          
          {/* Game Stats */}
          {gameStarted && (
            <div className="flex justify-between items-center mb-4 text-sm">
              <div className="bg-blue-100 px-3 py-2 rounded-lg">
                <p className="text-blue-600 font-semibold">Time</p>
                <p className="text-blue-800 font-bold">{formatTime(timeElapsed)}</p>
              </div>
              
              <div className="bg-green-100 px-3 py-2 rounded-lg">
                <p className="text-green-600 font-semibold">Moves</p>
                <p className="text-green-800 font-bold">{moves}</p>
              </div>
              
              <div className="bg-purple-100 px-3 py-2 rounded-lg">
                <p className="text-purple-600 font-semibold">Size</p>
                <p className="text-purple-800 font-bold">{maze.length}×{maze.length}</p>
              </div>
            </div>
          )}

          {/* Best Scores */}
          {(bestTime || bestMoves) && (
            <div className="flex justify-center gap-4 mb-4 text-xs">
              {bestTime && (
                <span className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded">
                  Best Time: {formatTime(bestTime)}
                </span>
              )}
              {bestMoves && (
                <span className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded">
                  Best Moves: {bestMoves}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Difficulty Selection */}
        {!gameStarted && (
          <div className="mb-6">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Choose Difficulty:
            </label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
            >
              {Object.entries(difficultySettings).map(([key, setting]) => (
                <option key={key} value={key}>
                  {setting.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Game Controls */}
        {!gameStarted && (
          <div className="text-center mb-6">
            <button
              onClick={startGame}
              className="bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-6 rounded-lg transition-colors"
            >
              Start Game
            </button>
          </div>
        )}

        {gameWon && (
          <div className="text-center mb-6">
            <p className="text-2xl font-bold text-green-600 mb-2">🎉 Congratulations!</p>
            <p className="text-gray-600 mb-4">
              Completed in {formatTime(timeElapsed)} with {moves} moves!
            </p>
            <div className="space-y-2">
              <button
                onClick={startGame}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg transition-colors"
              >
                New Maze
              </button>
              <button
                onClick={restartGame}
                className="w-full bg-gray-600 hover:bg-gray-700 text-white font-bold py-2 px-6 rounded-lg transition-colors"
              >
                Change Difficulty
              </button>
            </div>
          </div>
        )}

        {/* Maze Display */}
        {gameStarted && maze.length > 0 && (
          <div className="mb-4">
            <div className="flex justify-center mb-2">
              <div 
                className="grid border-2 border-gray-800 bg-gray-800"
                style={{
                  gridTemplateColumns: `repeat(${maze.length}, ${CELL_SIZE}px)`,
                  gap: '1px'
                }}
              >
                {maze.map((row, y) =>
                  row.map((cell, x) => {
                    const isPlayer = playerPosition.x === x && playerPosition.y === y
                    const isStart = x === 1 && y === 1
                    const isEnd = x === maze.length - 2 && y === maze.length - 2
                    const isWall = cell === 1
                    const isOnSolution = showSolution && solutionPath.some(pos => pos.x === x && pos.y === y)
                    
                    let cellClass = `w-6 h-6 flex items-center justify-center text-xs font-bold`
                    
                    if (isWall) {
                      cellClass += ' bg-gray-800'
                    } else if (isPlayer) {
                      cellClass += ' bg-blue-500 text-white'
                    } else if (isEnd) {
                      cellClass += ' bg-red-500'
                    } else if (isStart) {
                      cellClass += ' bg-green-500'
                    } else if (isOnSolution) {
                      cellClass += ' bg-yellow-200'
                    } else {
                      cellClass += ' bg-white'
                    }
                    
                    return (
                      <div key={`${x}-${y}`} className={cellClass}>
                        {isPlayer && '🚶'}
                        {isEnd && !isPlayer && '🏁'}
                        {isStart && !isPlayer && '🏠'}
                      </div>
                    )
                  })
                )}
              </div>
            </div>

            {/* Game Controls */}
            {gameActive && (
              <div className="flex justify-center gap-2 mb-4">
                <button
                  onClick={toggleSolution}
                  className="bg-yellow-500 hover:bg-yellow-600 text-white font-bold py-2 px-4 rounded-lg transition-colors text-sm"
                >
                  {showSolution ? 'Hide' : 'Show'} Solution
                </button>
                <button
                  onClick={startGame}
                  className="bg-purple-500 hover:bg-purple-600 text-white font-bold py-2 px-4 rounded-lg transition-colors text-sm"
                >
                  New Maze
                </button>
              </div>
            )}

            {/* Mobile Controls */}
            <div className="grid grid-cols-3 gap-2 max-w-48 mx-auto mb-4 md:hidden">
              <div></div>
              <button
                onClick={() => movePlayer('up')}
                className="bg-gray-200 hover:bg-gray-300 p-3 rounded-lg font-bold"
              >
                ↑
              </button>
              <div></div>
              <button
                onClick={() => movePlayer('left')}
                className="bg-gray-200 hover:bg-gray-300 p-3 rounded-lg font-bold"
              >
                ←
              </button>
              <div></div>
              <button
                onClick={() => movePlayer('right')}
                className="bg-gray-200 hover:bg-gray-300 p-3 rounded-lg font-bold"
              >
                →
              </button>
              <div></div>
              <button
                onClick={() => movePlayer('down')}
                className="bg-gray-200 hover:bg-gray-300 p-3 rounded-lg font-bold"
              >
                ↓
              </button>
              <div></div>
            </div>
          </div>
        )}

        {/* Instructions */}
        <div className="text-center">
          <p className="text-gray-600 text-sm mb-2">
            {!gameStarted 
              ? "🎯 Navigate from 🏠 to 🏁 in the shortest time and fewest moves!"
              : "🚶 Move with arrow keys or WASD • Find the shortest path to win!"
            }
          </p>
          
          {gameStarted && (
            <div className="bg-gray-100 p-3 rounded-lg">
              <p className="text-xs text-gray-600">
                🏠 Start • 🏁 Finish • 🚶 You • 💡 Yellow = Solution Path
              </p>
            </div>
          )}
        </div>

        {/* Controls Help */}
        <div className="mt-3 text-center text-xs text-gray-500">
          ⌨️ Arrow Keys or WASD to move • 📱 Touch buttons on mobile
        </div>
      </div>
    </div>
  )
}

export default App