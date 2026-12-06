"use strict";

(() => {
  const WIDTH = 960;
  const HEIGHT = 540;
  const State = Object.freeze({
    MENU: "MENU",
    PLAYING: "PLAYING",
    LEVEL_CLEAR: "LEVEL_CLEAR",
    GAME_OVER: "GAME_OVER"
  });

  class Game {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.state = State.MENU;
      this.time = 0;
      this.lastFrame = 0;
      this.frame = this.frame.bind(this);
      this.canvas.addEventListener("click", () => {
        if (this.state !== State.PLAYING) this.state = State.PLAYING;
      });
    }

    frame(timestamp) {
      const elapsed = this.lastFrame ? (timestamp - this.lastFrame) / 1000 : 0;
      const dt = Math.min(Math.max(elapsed, 0), 1 / 30);
      this.lastFrame = timestamp;
      this.time += dt;
      this.update(dt);
      this.render();
      requestAnimationFrame(this.frame);
    }

    update(dt) {
      if (this.state === State.PLAYING) this.time += dt;
    }

    render() {
      const ctx = this.ctx;
      ctx.fillStyle = "#10171d";
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      ctx.strokeStyle = "rgba(80, 119, 130, .12)";
      ctx.lineWidth = 1;
      for (let x = 0; x <= WIDTH; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, HEIGHT);
        ctx.stroke();
      }
      for (let y = 0; y <= HEIGHT; y += 48) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(WIDTH, y);
        ctx.stroke();
      }
      ctx.strokeStyle = "#273b42";
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, WIDTH - 8, HEIGHT - 8);

      if (this.state === State.MENU) {
        ctx.textAlign = "center";
        ctx.fillStyle = "#eaf7fa";
        ctx.font = "900 54px Segoe UI, sans-serif";
        ctx.fillText("MAGNET FIGHTER", WIDTH / 2, 220);
        ctx.fillStyle = "#50e4f2";
        ctx.font = "600 16px Segoe UI, sans-serif";
        ctx.fillText("CLICK TO ENTER THE ARENA", WIDTH / 2, 274);
      }
    }
  }

  const canvas = document.getElementById("game");
  if (!canvas) throw new Error("Missing #game canvas.");
  const game = new Game(canvas);
  requestAnimationFrame(game.frame);
})();
