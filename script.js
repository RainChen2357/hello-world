// 画布和上下文
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const customCursor = document.getElementById("customCursor");
const themeToggle = document.getElementById("themeToggle");
const themeIcon = themeToggle.querySelector(".theme-icon");

// 设置画布大小
function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

// 主题管理类
class ThemeManager {
  constructor() {
    this.currentTheme = localStorage.getItem("theme") || "dark";
    this.init();
  }

  init() {
    this.applyTheme(this.currentTheme);
    this.setupEventListeners();
  }

  setupEventListeners() {
    themeToggle.addEventListener("click", () => {
      this.toggleTheme();
    });
  }

  toggleTheme() {
    this.currentTheme = this.currentTheme === "dark" ? "light" : "dark";
    this.applyTheme(this.currentTheme);
    localStorage.setItem("theme", this.currentTheme);
  }

  applyTheme(theme) {
    const body = document.body;

    if (theme === "light") {
      body.classList.add("light-theme");
      themeIcon.textContent = "☀️";
    } else {
      body.classList.remove("light-theme");
      themeIcon.textContent = "🌙";
    }
  }
}

// 线条类
class Line {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = (Math.random() - 0.5) * 2;
    this.vy = (Math.random() - 0.5) * 2;
    this.originalX = x;
    this.originalY = y;
    this.targetX = x;
    this.targetY = y;
    this.attraction = 0;
    this.maxAttraction = 0.1;
    this.returnSpeed = 0.02;
    this.isAttracted = false;
  }

  update(mouseX, mouseY, mouseSpeed) {
    const dx = mouseX - this.x;
    const dy = mouseY - this.y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    // 如果鼠标移动太快，减少吸引力
    const speedFactor = Math.max(0, 1 - mouseSpeed * 0.01);

    if (distance < 150) {
      // 鼠标在附近，开始吸引
      this.attraction = Math.min(
        this.attraction + 0.05,
        this.maxAttraction * speedFactor
      );
      this.isAttracted = true;

      // 计算朝向鼠标的力
      const force = this.attraction * (1 - distance / 150);
      this.targetX = this.x + dx * force;
      this.targetY = this.y + dy * force;
    } else {
      // 鼠标远离，逐渐回到原位置
      this.attraction = Math.max(this.attraction - 0.02, 0);
      this.isAttracted = false;
      this.targetX = this.originalX;
      this.targetY = this.originalY;
    }

    // 平滑移动到目标位置
    this.x += (this.targetX - this.x) * this.returnSpeed;
    this.y += (this.targetY - this.y) * this.returnSpeed;

    // 添加轻微的随机运动
    if (!this.isAttracted) {
      this.x += this.vx * 0.1;
      this.y += this.vy * 0.1;

      // 边界反弹
      if (this.x < 0 || this.x > canvas.width) this.vx *= -1;
      if (this.y < 0 || this.y > canvas.height) this.vy *= -1;

      // 保持在画布内
      this.x = Math.max(0, Math.min(canvas.width, this.x));
      this.y = Math.max(0, Math.min(canvas.height, this.y));
    }
  }

  draw() {
    ctx.beginPath();
    ctx.arc(this.x, this.y, 1, 0, Math.PI * 2);

    // 根据主题选择颜色
    const isLightTheme = document.body.classList.contains("light-theme");
    const baseColor = isLightTheme ? "255, 107, 53" : "0, 212, 255";
    const alpha = 0.3 + this.attraction * 0.7;

    ctx.fillStyle = `rgba(${baseColor}, ${alpha})`;
    ctx.fill();
  }
}

// 连接线类
class Connection {
  constructor(line1, line2) {
    this.line1 = line1;
    this.line2 = line2;
    this.distance = 0;
    this.maxDistance = 100;
    this.opacity = 0;
  }

  update() {
    const dx = this.line1.x - this.line2.x;
    const dy = this.line1.y - this.line2.y;
    this.distance = Math.sqrt(dx * dx + dy * dy);

    if (this.distance < this.maxDistance) {
      this.opacity = Math.max(0, 1 - this.distance / this.maxDistance);
    } else {
      this.opacity = 0;
    }
  }

  draw() {
    if (this.opacity > 0) {
      ctx.beginPath();
      ctx.moveTo(this.line1.x, this.line1.y);
      ctx.lineTo(this.line2.x, this.line2.y);

      // 根据主题选择颜色
      const isLightTheme = document.body.classList.contains("light-theme");
      const baseColor = isLightTheme ? "255, 107, 53" : "0, 212, 255";

      ctx.strokeStyle = `rgba(${baseColor}, ${this.opacity * 0.3})`;
      ctx.lineWidth = 0.5;
      ctx.stroke();
    }
  }
}

// 主应用类
class InteractiveCanvas {
  constructor() {
    this.lines = [];
    this.connections = [];
    this.mouseX = 0;
    this.mouseY = 0;
    this.lastMouseX = 0;
    this.lastMouseY = 0;
    this.mouseSpeed = 0;
    this.animationId = null;

    this.init();
  }

  init() {
    resizeCanvas();
    this.createLines();
    this.createConnections();
    this.setupEventListeners();
    this.animate();
  }

  createLines() {
    const lineCount = 80;
    for (let i = 0; i < lineCount; i++) {
      const x = Math.random() * canvas.width;
      const y = Math.random() * canvas.height;
      this.lines.push(new Line(x, y));
    }
  }

  createConnections() {
    for (let i = 0; i < this.lines.length; i++) {
      for (let j = i + 1; j < this.lines.length; j++) {
        this.connections.push(new Connection(this.lines[i], this.lines[j]));
      }
    }
  }

  setupEventListeners() {
    // 鼠标移动事件
    canvas.addEventListener("mousemove", (e) => {
      this.lastMouseX = this.mouseX;
      this.lastMouseY = this.mouseY;
      this.mouseX = e.clientX;
      this.mouseY = e.clientY;

      // 计算鼠标速度
      const dx = this.mouseX - this.lastMouseX;
      const dy = this.mouseY - this.lastMouseY;
      this.mouseSpeed = Math.sqrt(dx * dx + dy * dy);

      // 更新自定义光标位置
      this.updateCustomCursor(e.clientX, e.clientY);
    });

    // 窗口大小改变事件
    window.addEventListener("resize", () => {
      resizeCanvas();
      // 重新创建线条以适应新的画布大小
      this.lines = [];
      this.connections = [];
      this.createLines();
      this.createConnections();
    });

    // 鼠标离开画布时重置速度
    canvas.addEventListener("mouseleave", () => {
      this.mouseSpeed = 0;
      // 隐藏自定义光标
      customCursor.style.display = "none";
    });

    // 鼠标进入画布时显示自定义光标
    canvas.addEventListener("mouseenter", () => {
      customCursor.style.display = "block";
    });
  }

  updateCustomCursor(x, y) {
    // 根据鼠标速度调整光标大小
    const size = Math.max(15, 25 - this.mouseSpeed * 0.5);
    customCursor.style.width = size + "px";
    customCursor.style.height = size + "px";

    // 更新光标位置
    customCursor.style.left = x - size / 2 + "px";
    customCursor.style.top = y - size / 2 + "px";

    // 根据主题和鼠标速度调整发光效果
    const isLightTheme = document.body.classList.contains("light-theme");
    const baseColor = isLightTheme ? "255, 107, 53" : "0, 212, 255";
    const glowIntensity = Math.max(0.3, 1 - this.mouseSpeed * 0.02);
    customCursor.style.boxShadow = `0 0 ${
      20 * glowIntensity
    }px rgba(${baseColor}, ${0.5 * glowIntensity})`;
  }

  update() {
    // 更新所有线条
    this.lines.forEach((line) => {
      line.update(this.mouseX, this.mouseY, this.mouseSpeed);
    });

    // 更新所有连接
    this.connections.forEach((connection) => {
      connection.update();
    });
  }

  draw() {
    // 清空画布
    ctx.fillStyle = "rgba(10, 10, 10, 0.1)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 绘制连接线
    this.connections.forEach((connection) => {
      connection.draw();
    });

    // 绘制线条点
    this.lines.forEach((line) => {
      line.draw();
    });
  }

  animate() {
    this.update();
    this.draw();
    this.animationId = requestAnimationFrame(() => this.animate());
  }
}

// 页面加载完成后启动应用
window.addEventListener("load", () => {
  new ThemeManager();
  new InteractiveCanvas();
});

// 防止右键菜单
canvas.addEventListener("contextmenu", (e) => {
  e.preventDefault();
});
