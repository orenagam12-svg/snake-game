const GRID_SIZE = 16;
const TICK_MS = 140;

const DIRECTION_VECTORS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const OPPOSITES = {
  up: "down",
  down: "up",
  left: "right",
  right: "left",
};

export function createInitialState(options = {}) {
  const gridSize = options.gridSize ?? GRID_SIZE;
  const rng = options.rng ?? Math.random;
  const snake = [
    { x: 5, y: 8 },
    { x: 4, y: 8 },
    { x: 3, y: 8 },
  ];

  return {
    gridSize,
    rng,
    score: 0,
    status: "idle",
    snake,
    direction: "right",
    queuedDirection: "right",
    food: spawnFood(snake, gridSize, rng),
  };
}

export function restartState(state) {
  return createInitialState({ gridSize: state.gridSize, rng: state.rng });
}

export function queueDirection(state, requestedDirection) {
  if (!DIRECTION_VECTORS[requestedDirection]) {
    return state;
  }

  const activeDirection = state.queuedDirection ?? state.direction;
  const isReverse = OPPOSITES[activeDirection] === requestedDirection;
  if (state.snake.length > 1 && isReverse) {
    return state;
  }

  return {
    ...state,
    queuedDirection: requestedDirection,
    status: state.status === "idle" ? "running" : state.status,
  };
}

export function togglePause(state) {
  if (state.status === "running") {
    return { ...state, status: "paused" };
  }

  if (state.status === "paused" || state.status === "idle") {
    return { ...state, status: "running" };
  }

  return state;
}

export function stepState(state) {
  if (state.status !== "running") {
    return state;
  }

  const direction = state.queuedDirection ?? state.direction;
  const offset = DIRECTION_VECTORS[direction];
  const nextHead = {
    x: state.snake[0].x + offset.x,
    y: state.snake[0].y + offset.y,
  };
  const ateFood = state.food && positionsEqual(nextHead, state.food);
  const collisionBody = ateFood ? state.snake : state.snake.slice(0, -1);

  if (isWallCollision(nextHead, state.gridSize) || isSelfCollision(nextHead, collisionBody)) {
    return {
      ...state,
      direction,
      queuedDirection: direction,
      status: "game-over",
    };
  }

  const nextSnake = ateFood
    ? [nextHead, ...state.snake]
    : [nextHead, ...state.snake.slice(0, -1)];
  const nextFood = ateFood ? spawnFood(nextSnake, state.gridSize, state.rng) : state.food;

  return {
    ...state,
    snake: nextSnake,
    direction,
    queuedDirection: direction,
    food: nextFood,
    score: ateFood ? state.score + 1 : state.score,
  };
}

export function spawnFood(snake, gridSize, rng = Math.random) {
  const occupied = new Set(snake.map((segment) => `${segment.x},${segment.y}`));
  const openCells = [];

  for (let y = 0; y < gridSize; y += 1) {
    for (let x = 0; x < gridSize; x += 1) {
      const key = `${x},${y}`;
      if (!occupied.has(key)) {
        openCells.push({ x, y });
      }
    }
  }

  if (openCells.length === 0) {
    return null;
  }

  const index = Math.floor(rng() * openCells.length);
  return openCells[index];
}

function isWallCollision(position, gridSize) {
  return (
    position.x < 0 ||
    position.y < 0 ||
    position.x >= gridSize ||
    position.y >= gridSize
  );
}

function isSelfCollision(position, snake) {
  return snake.some((segment) => positionsEqual(segment, position));
}

function positionsEqual(a, b) {
  return a.x === b.x && a.y === b.y;
}

function mountGame() {
  const board = document.querySelector("#game-board");
  const score = document.querySelector("#score");
  const status = document.querySelector("#status");
  const pauseButton = document.querySelector("#pause-button");
  const restartButton = document.querySelector("#restart-button");
  const controlButtons = document.querySelectorAll("[data-direction]");

  if (!board || !score || !status || !pauseButton || !restartButton) {
    return;
  }

  const cells = [];
  for (let index = 0; index < GRID_SIZE * GRID_SIZE; index += 1) {
    const cell = document.createElement("div");
    cell.className = "cell";
    cell.setAttribute("role", "gridcell");
    board.appendChild(cell);
    cells.push(cell);
  }

  let state = createInitialState();

  const render = () => {
    for (const cell of cells) {
      cell.className = "cell";
    }

    if (state.food) {
      cells[toCellIndex(state.food.x, state.food.y)].classList.add("food");
    }

    state.snake.forEach((segment, index) => {
      const cell = cells[toCellIndex(segment.x, segment.y)];
      cell.classList.add("snake");
      if (index === 0) {
        cell.classList.add("head");
      }
    });

    score.textContent = String(state.score);
    status.textContent = getStatusText(state.status);
    pauseButton.textContent = state.status === "paused" ? "Resume" : "Pause";
    pauseButton.disabled = state.status === "game-over";
  };

  const applyDirection = (direction) => {
    state = queueDirection(state, direction);
    render();
  };

  const handleKeydown = (event) => {
    const direction = getDirectionFromKey(event.key);
    if (direction) {
      event.preventDefault();
      applyDirection(direction);
      return;
    }

    if (event.key === " ") {
      event.preventDefault();
      state = togglePause(state);
      render();
      return;
    }

    if (event.key === "Enter" && state.status === "game-over") {
      state = restartState(state);
      render();
    }
  };

  document.addEventListener("keydown", handleKeydown);

  controlButtons.forEach((button) => {
    button.addEventListener("click", () => {
      applyDirection(button.dataset.direction);
    });
  });

  pauseButton.addEventListener("click", () => {
    state = togglePause(state);
    render();
  });

  restartButton.addEventListener("click", () => {
    state = restartState(state);
    render();
  });

  window.setInterval(() => {
    state = stepState(state);
    render();
  }, TICK_MS);

  render();
}

function toCellIndex(x, y) {
  return y * GRID_SIZE + x;
}

function getDirectionFromKey(key) {
  switch (key) {
    case "ArrowUp":
    case "w":
    case "W":
      return "up";
    case "ArrowDown":
    case "s":
    case "S":
      return "down";
    case "ArrowLeft":
    case "a":
    case "A":
      return "left";
    case "ArrowRight":
    case "d":
    case "D":
      return "right";
    default:
      return null;
  }
}

function getStatusText(status) {
  switch (status) {
    case "running":
      return "Running";
    case "paused":
      return "Paused";
    case "game-over":
      return "Game over. Press Restart or Enter to play again.";
    case "idle":
    default:
      return "Press an arrow key or WASD to start.";
  }
}

mountGame();
