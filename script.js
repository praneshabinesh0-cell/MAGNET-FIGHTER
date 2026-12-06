"use strict";

(() => {
  const WIDTH = 960;
  const HEIGHT = 540;
  const State = Object.freeze({
    MENU: "MENU",
    PLAYING: "PLAYING",
    PAUSED: "PAUSED",
    LEVEL_SELECT: "LEVEL_SELECT",
    LEVEL_CLEAR: "LEVEL_CLEAR",
    GAME_OVER: "GAME_OVER"
  });

  const LEVEL_DATA = [
    { name: "Scrapyard Foundry", waves: [["drone", "drone", "drone"], ["drone", "drone", "drone", "drone", "shield"], ["drone", "drone", "shield", "shield"]],
      objects: [["crate", 310, 190], ["crate", 650, 200], ["anchor", 390, 385], ["barrel", 260, 330], ["barrel", 680, 325], ["battery", 500, 140]],
      hazards: [["tesla", 190, 130], ["tesla", 770, 425], ["crusher", 438, 246, 84, 26], ["spikes", 310, 477, 190, 18]] },
    { name: "The Smelting Floor", waves: [["drone", "drone", "golem"], ["drone", "shield", "golem"], ["drone", "drone", "shield", "golem"]],
      objects: [["crate", 250, 150], ["crate", 700, 380], ["anchor", 500, 460], ["barrel", 190, 360]],
      hazards: [["lava", 380, 180, 200, 180], ["spikes", 370, 255, 220, 22], ["crusher", 100, 235, 74, 30]] },
    { name: "Security Checkpoint", waves: [["shield", "drone", "drone"], ["shield", "shield", "drone"], ["shield", "drone", "drone", "drone"]],
      objects: [["crate", 250, 190], ["crate", 250, 350], ["crate", 710, 190], ["crate", 710, 350], ["barrel", 360, 270], ["barrel", 680, 300]],
      hazards: [["crusher", 450, 180, 90, 28], ["crusher", 450, 330, 90, 28]] },
    { name: "High-Voltage Substation", waves: [["drone", "drone", "sniper"], ["shield", "drone", "sniper"], ["drone", "shield", "sniper", "drone"]],
      objects: [["crate", 280, 210], ["battery", 480, 270], ["anchor", 690, 390]],
      hazards: [["tesla", 240, 160], ["tesla", 480, 270], ["tesla", 720, 390]] },
    { name: "Scrap Colossus", waves: [["drone", "drone", "shield"], ["drone", "drone"], ["colossus", "drone", "shield"]],
      objects: [["anchor", 280, 250], ["anchor", 680, 250], ["battery", 480, 450]],
      hazards: [["tesla", 180, 270], ["tesla", 780, 270]] },
    { name: "Mag-Lev Freight Train", waves: [["sniper", "drone", "drone"], ["sniper", "sniper", "shield"], ["sniper", "golem", "drone"]],
      objects: [["anchor", 240, 270], ["anchor", 720, 270], ["crate", 470, 200]],
      hazards: [["spikes", 350, 500, 260, 18]], trainCars: [[80, 120, 800, 95], [80, 325, 800, 95]] },
    { name: "Stone Quarry Outpost", waves: [["golem", "drone", "drone"], ["golem", "golem"], ["golem", "shield", "drone"]],
      objects: [["crate", 290, 180], ["crate", 680, 350], ["crate", 480, 420], ["anchor", 500, 130]],
      hazards: [["crusher", 440, 270, 80, 28]] },
    { name: "Jammer Relay Tower", waves: [["leech", "shield", "drone"], ["leech", "shield", "shield"], ["leech", "sniper", "drone", "shield"]],
      objects: [["crate", 300, 240], ["barrel", 600, 240], ["battery", 480, 420]],
      hazards: [["tesla", 240, 270], ["tesla", 720, 270]] },
    { name: "Reactor Core Gauntlet", waves: [["sniper", "golem", "drone"], ["sniper", "shield", "golem"], ["sniper", "sniper", "golem", "drone"]],
      objects: [["anchor", 220, 270], ["barrel", 480, 180], ["battery", 480, 360], ["anchor", 740, 270]],
      hazards: [["crusher", 430, 250, 100, 32], ["tesla", 210, 140], ["tesla", 750, 400], ["spikes", 350, 500, 260, 18]] },
    { name: "The Polarity Sovereign", waves: [["drone", "shield", "sniper"], ["golem", "leech", "sniper"], ["sovereign"]],
      objects: [["anchor", 240, 180], ["anchor", 720, 360], ["battery", 480, 270], ["generator", 220, 350], ["generator", 740, 190]],
      hazards: [["tesla", 210, 270], ["tesla", 750, 270], ["crusher", 440, 250, 80, 32]] }
  ];

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  class PhysicsObject {
    constructor(x, y, options = {}) {
      this.x = x;
      this.y = y;
      this.vx = 0;
      this.vy = 0;
      this.mass = options.mass ?? 1;
      this.radius = options.radius ?? 15;
      this.friction = options.friction ?? 0.985;
      this.magneticMass = options.magneticMass ?? 1;
      this.color = options.color ?? "#a77843";
      this.name = options.name ?? "scrap";
      this.held = false;
      this.thrown = false;
      this.hitEnemies = new Set();
      this.trail = [];
    }

    update(dt) {
      if (this.thrown && Math.hypot(this.vx, this.vy) > 150) {
        this.trail.push({ x: this.x, y: this.y });
        if (this.trail.length > 8) this.trail.shift();
      }
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      const damping = Math.pow(this.friction, dt * 60);
      this.vx *= damping;
      this.vy *= damping;
    }

    render(ctx) {
      ctx.save();
      if (this.trail.length > 1 && this.thrown) {
        ctx.strokeStyle = "rgba(255, 202, 117, .35)";
        ctx.lineWidth = Math.max(1, this.radius / 5);
        ctx.beginPath();
        ctx.moveTo(this.trail[0].x, this.trail[0].y);
        for (const point of this.trail) ctx.lineTo(point.x, point.y);
        ctx.lineTo(this.x, this.y);
        ctx.stroke();
      }
      ctx.translate(this.x, this.y);
      ctx.rotate(Math.atan2(this.vy, this.vx) * 0.06);
      ctx.fillStyle = this.color;
      ctx.strokeStyle = "#e7bb78";
      ctx.lineWidth = 2;
      ctx.fillRect(-this.radius, -this.radius, this.radius * 2, this.radius * 2);
      ctx.strokeRect(-this.radius, -this.radius, this.radius * 2, this.radius * 2);
      ctx.strokeStyle = "#573e2e";
      ctx.beginPath();
      ctx.moveTo(-this.radius + 5, 0);
      ctx.lineTo(this.radius - 5, 0);
      ctx.moveTo(0, -this.radius + 5);
      ctx.lineTo(0, this.radius - 5);
      ctx.stroke();
      ctx.restore();
    }
  }

  class UpgradePickup {
    constructor(x, y, type) {
      this.x = x;
      this.y = y;
      this.type = type;
      this.life = 14;
    }

    render(ctx, time) {
      ctx.save();
      ctx.translate(this.x, this.y + Math.sin(time * 4) * 4);
      ctx.fillStyle = "#183c43";
      ctx.strokeStyle = "#5ef3dc";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#c5fff1";
      ctx.font = "900 13px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(this.type.slice(0, 1).toUpperCase(), 0, 5);
      ctx.restore();
    }
  }

  class ExplosiveBarrel extends PhysicsObject {
    constructor(x, y) {
      super(x, y, { name: "explosive barrel", mass: 1.2, radius: 17, magneticMass: 1, color: "#b84d3e" });
      this.explosive = true;
    }

    render(ctx) {
      super.render(ctx);
      ctx.fillStyle = "#ffca62";
      ctx.fillRect(this.x - 4, this.y - this.radius + 3, 8, 5);
    }
  }

  class EMPBattery extends PhysicsObject {
    constructor(x, y) {
      super(x, y, { name: "charged EMP battery", mass: 1.1, radius: 15, magneticMass: 1, color: "#39818a" });
      this.empBattery = true;
    }

    render(ctx) {
      super.render(ctx);
      ctx.fillStyle = "#9bffff";
      ctx.fillRect(this.x - 7, this.y - 3, 14, 6);
    }
  }

  class GeneratorPylon extends PhysicsObject {
    constructor(x, y) {
      super(x, y, { name: "generator pylon", mass: 3, radius: 24, magneticMass: 0, color: "#586c78" });
      this.isGenerator = true;
      this.hp = 8;
      this.destroyed = false;
    }

    takeDamage(amount) {
      this.hp -= amount;
      if (this.hp <= 0) this.destroyed = true;
    }

    render(ctx) {
      if (this.destroyed) return;
      super.render(ctx);
      ctx.strokeStyle = "#78edff";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius + 5, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  class MetalSlug extends PhysicsObject {
    constructor(x, y, vx, vy, owner = "enemy") {
      super(x, y, { name: "metal slug", mass: 0.2, radius: 5, magneticMass: 1, color: "#b8d5db" });
      this.vx = vx;
      this.vy = vy;
      this.owner = owner;
      this.isProjectile = true;
    }

    render(ctx) {
      ctx.save();
      ctx.strokeStyle = this.owner === "player" ? "#65f5ff" : "#ff765f";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(this.x, this.y);
      ctx.lineTo(this.x - this.vx * 0.025, this.y - this.vy * 0.025);
      ctx.stroke();
      ctx.restore();
    }
  }

  class Enemy extends PhysicsObject {
    constructor(x, y, options = {}) {
      super(x, y, {
        mass: options.mass ?? 0.8,
        radius: options.radius ?? 17,
        magneticMass: options.magneticMass ?? 0,
        color: options.color ?? "#b94f59",
        name: options.name ?? "enemy"
      });
      this.hp = options.hp ?? 3;
      this.maxHp = this.hp;
      this.stun = 0;
      this.knockbackResistance = options.knockbackResistance ?? 0.2;
      this.flash = 0;
      this.isEnemy = true;
    }

    takeDamage(amount, knockbackX = 0, knockbackY = 0) {
      this.hp -= amount;
      this.flash = 0.14;
      this.vx += knockbackX * (1 - this.knockbackResistance);
      this.vy += knockbackY * (1 - this.knockbackResistance);
      if (this.hp <= 0) this.defeated = true;
    }

    updateEnemy(dt) {
      this.stun = Math.max(0, this.stun - dt);
      this.flash = Math.max(0, this.flash - dt);
      this.update(dt);
    }

    render(ctx) {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.fillStyle = this.flash > 0 ? "#fff2cf" : this.color;
      ctx.strokeStyle = this.stun > 0 ? "#70eaff" : "#f08c76";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#22191d";
      ctx.fillRect(-this.radius * 0.45, -3, this.radius * 0.9, 6);
      ctx.restore();
    }
  }

  class ScrapDrone extends Enemy {
    constructor(x, y) {
      super(x, y, { name: "Scrap Drone", hp: 3, mass: 0.65, radius: 15, magneticMass: 1, color: "#b85b58" });
      this.type = "drone";
    }

    chase(player, dt) {
      if (this.stun > 0) return;
      const dx = player.x - this.x;
      const dy = player.y - this.y;
      const distance = Math.hypot(dx, dy) || 1;
      this.vx += (dx / distance) * 90 * dt;
      this.vy += (dy / distance) * 90 * dt;
    }
  }

  class RiotShieldBot extends Enemy {
    constructor(x, y) {
      super(x, y, { name: "Riot Shield Bot", hp: 5, mass: 1.4, radius: 19, magneticMass: 0, color: "#81545f", knockbackResistance: 0.55 });
      this.type = "shield";
      this.shield = new PhysicsObject(x - 24, y, {
        name: "detached shield", magneticMass: 1, mass: 1.3, radius: 12, color: "#667f8c"
      });
      this.shield.owner = this;
      this.shield.attached = true;
    }

    chase(player, dt) {
      if (this.stun > 0) return;
      const dx = player.x - this.x;
      const dy = player.y - this.y;
      const distance = Math.hypot(dx, dy) || 1;
      this.vx += (dx / distance) * 55 * dt;
      this.vy += (dy / distance) * 55 * dt;
    }
  }

  class StoneGolem extends Enemy {
    constructor(x, y) {
      super(x, y, { name: "Stone Golem", hp: 9, mass: 3.2, radius: 25, magneticMass: 0, color: "#777d73", knockbackResistance: 0.82 });
      this.type = "golem";
      this.armor = 3;
    }

    chase(player, dt) {
      if (this.stun > 0) return;
      const dx = player.x - this.x;
      const dy = player.y - this.y;
      const distance = Math.hypot(dx, dy) || 1;
      this.vx += (dx / distance) * 28 * dt;
      this.vy += (dy / distance) * 28 * dt;
    }

    render(ctx) {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.fillStyle = this.flash > 0 ? "#fff2cf" : this.color;
      ctx.strokeStyle = this.armor > 0 ? "#c8aa79" : "#f08c76";
      ctx.lineWidth = this.armor > 0 ? 4 : 2;
      ctx.beginPath();
      for (let point = 0; point < 7; point += 1) {
        const angle = point / 7 * Math.PI * 2;
        const radius = this.radius * (point % 2 ? 0.82 : 1);
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        if (point === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  class ScrapColossus extends Enemy {
    constructor(x, y) {
      super(x, y, { name: "Scrap Colossus", hp: 42, mass: 5, radius: 48, magneticMass: 0, color: "#815d47", knockbackResistance: 0.9 });
      this.type = "colossus";
      this.platesRemaining = 4;
      this.rotation = 0;
      this.plates = Array.from({ length: 4 }, (_, index) => {
        const plate = new PhysicsObject(x, y, {
          name: "colossus armor plate", mass: 1.8, radius: 15, magneticMass: 1, color: "#9b7756"
        });
        plate.attached = true;
        plate.owner = this;
        plate.plateIndex = index;
        return plate;
      });
    }

    chase(player, dt) {
      const dx = player.x - this.x;
      const dy = player.y - this.y;
      const distance = Math.hypot(dx, dy) || 1;
      this.rotation = Math.atan2(dy, dx);
      if (this.stun <= 0) {
        this.vx += (dx / distance) * 20 * dt;
        this.vy += (dy / distance) * 20 * dt;
      }
    }

    takeDamage(amount, knockbackX = 0, knockbackY = 0) {
      if (this.platesRemaining > 0) {
        this.flash = 0.08;
        return;
      }
      super.takeDamage(amount, knockbackX, knockbackY);
    }

    render(ctx) {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.fillStyle = this.flash > 0 ? "#fff2cf" : this.color;
      ctx.strokeStyle = this.platesRemaining > 0 ? "#ffc76b" : "#6ce9f1";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = this.platesRemaining > 0 ? "#503d34" : "#5df5ff";
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  class RailgunSniper extends Enemy {
    constructor(x, y) {
      super(x, y, { name: "Railgun Sniper", hp: 5, mass: 1.2, radius: 17, magneticMass: 1, color: "#775c78" });
      this.type = "sniper";
      this.fireCooldown = 1.2;
      this.lockTime = 0;
      this.aimAngle = 0;
    }

    think(player, dt, fire) {
      this.aimAngle = Math.atan2(player.y - this.y, player.x - this.x);
      this.fireCooldown -= dt;
      this.lockTime = Math.min(1, this.lockTime + dt * 0.65);
      if (this.fireCooldown > 0 || this.lockTime < 1) return;
      fire(new MetalSlug(this.x, this.y, Math.cos(this.aimAngle) * 620, Math.sin(this.aimAngle) * 620));
      this.fireCooldown = 2.2;
      this.lockTime = 0;
    }

    render(ctx) {
      if (this.lockTime > 0) {
        ctx.save();
        ctx.strokeStyle = `rgba(255, 75, 82, ${0.22 + this.lockTime * 0.45})`;
        ctx.lineWidth = this.lockTime > 0.75 ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(this.x, this.y);
        ctx.lineTo(this.x + Math.cos(this.aimAngle) * 850, this.y + Math.sin(this.aimAngle) * 850);
        ctx.stroke();
        ctx.restore();
      }
      super.render(ctx);
    }
  }

  class PolarityLeech extends Enemy {
    constructor(x, y) {
      super(x, y, { name: "Polarity Leech", hp: 4, mass: 0.9, radius: 16, magneticMass: 0, color: "#9850a8" });
      this.type = "leech";
      this.jamRadius = 138;
    }

    chase(player, dt) {
      if (this.stun > 0) return;
      const dx = player.x - this.x;
      const dy = player.y - this.y;
      const distance = Math.hypot(dx, dy) || 1;
      this.vx += (dx / distance) * 40 * dt;
      this.vy += (dy / distance) * 40 * dt;
    }

    render(ctx) {
      ctx.save();
      ctx.strokeStyle = "rgba(199, 101, 255, .22)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.jamRadius, 0, Math.PI * 2);
      ctx.stroke();
      super.render(ctx);
      ctx.restore();
    }
  }

  class PolaritySovereign extends Enemy {
    constructor(x, y) {
      super(x, y, { name: "Polarity Sovereign", hp: 80, mass: 8, radius: 52, magneticMass: 0, color: "#8e426b", knockbackResistance: 0.94 });
      this.type = "sovereign";
      this.polarity = "pull";
      this.polarityTimer = 4;
      this.generators = [];
      this.polarityChanged = false;
    }

    think(player, dt, fire, objects) {
      this.polarityTimer -= dt;
      if (this.polarityTimer <= 0) {
        this.polarity = this.polarity === "pull" ? "repel" : "pull";
        this.polarityTimer = 4;
        this.polarityChanged = true;
      }
      const dx = this.x - player.x;
      const dy = this.y - player.y;
      const distance = Math.hypot(dx, dy) || 1;
      if (this.polarity === "pull" && distance < 360) {
        player.vx += (dx / distance) * 280 * dt;
        player.vy += (dy / distance) * 280 * dt;
      } else if (this.polarity === "repel") {
        for (const object of objects) {
          if (object.held || object.attached || object.isGenerator) continue;
          const ox = object.x - this.x;
          const oy = object.y - this.y;
          const range = Math.hypot(ox, oy);
          if (range > 250) continue;
          const strength = range || 1;
          object.vx += (ox / strength) * 240 * dt;
          object.vy += (oy / strength) * 240 * dt;
        }
      }
    }

    takeDamage(amount, knockbackX = 0, knockbackY = 0) {
      if (this.generators.some((generator) => !generator.destroyed)) {
        this.flash = 0.08;
        return;
      }
      super.takeDamage(amount, knockbackX, knockbackY);
    }

    render(ctx) {
      ctx.save();
      ctx.strokeStyle = this.polarity === "pull" ? "rgba(60, 222, 255, .35)" : "rgba(255, 91, 126, .35)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(this.x, this.y, 100 + Math.sin(this.polarityTimer * 2) * 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      super.render(ctx);
    }
  }

  class TeslaCoil {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.radius = 34;
      this.phase = Math.random() * Math.PI * 2;
      this.active = false;
      this.pulse = 0;
      this.nextShockAt = 0;
      this.kind = "tesla";
    }

    update(dt, now, enemies) {
      this.phase += dt;
      const cycle = this.phase % 3.2;
      this.active = cycle < 0.32;
      this.telegraph = cycle > 2.45;
      this.pulse = this.active ? 1 : Math.max(0, this.pulse - dt * 2);
      if (!this.active || now < this.nextShockAt) return;
      const target = enemies.find((enemy) => Math.hypot(enemy.x - this.x, enemy.y - this.y) < this.radius + enemy.radius);
      if (!target) return;
      target.takeDamage(2, (target.x - this.x) * 2, (target.y - this.y) * 2);
      if (target.defeated) target.defeatedByHazard = true;
      target.stun = Math.max(target.stun, 0.8);
      this.nextShockAt = now + 0.9;
    }

    render(ctx) {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.fillStyle = "#263941";
      ctx.strokeStyle = this.active ? "#9efbff" : "#54707a";
      ctx.lineWidth = this.active ? 3 : 2;
      ctx.fillRect(-18, -28, 36, 56);
      ctx.strokeRect(-18, -28, 36, 56);
      ctx.fillStyle = this.active ? "#55f4ff" : "#35535e";
      ctx.fillRect(-7, -21, 14, 42);
      if (this.telegraph) {
        ctx.strokeStyle = `rgba(111, 240, 255, ${0.3 + Math.sin(this.phase * 12) * 0.2})`;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius + 8, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (this.active) {
        ctx.strokeStyle = "#b7fbff";
        ctx.beginPath();
        ctx.moveTo(-this.radius, 0);
        ctx.lineTo(-8, -8);
        ctx.lineTo(7, 7);
        ctx.lineTo(this.radius, -2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  class CrusherTrap {
    constructor(x, y, width, height, kind) {
      this.x = x;
      this.baseX = x;
      this.y = y;
      this.width = width;
      this.height = height;
      this.kind = kind;
      this.active = false;
    }

    update(dt, now, enemies) {
      if (this.kind === "crusher") this.x = this.baseX + Math.sin(now * 0.9) * 34;
      this.active = this.kind === "spikes" || Math.sin(now * 1.4) > -0.15;
      if (!this.active) return;
      for (const enemy of enemies) {
        const overlaps = enemy.x + enemy.radius > this.x && enemy.x - enemy.radius < this.x + this.width &&
          enemy.y + enemy.radius > this.y && enemy.y - enemy.radius < this.y + this.height;
        if (overlaps && (enemy.thrown || enemy.magnetized)) {
          enemy.defeated = true;
          enemy.defeatedByHazard = true;
        }
      }
    }

    render(ctx) {
      ctx.save();
      if (this.kind === "spikes") {
        ctx.fillStyle = "#392b31";
        ctx.fillRect(this.x, this.y, this.width, this.height);
        ctx.fillStyle = this.active ? "#ff6559" : "#80514d";
        for (let x = this.x; x < this.x + this.width; x += 20) {
          ctx.beginPath();
          ctx.moveTo(x, this.y + this.height);
          ctx.lineTo(x + 10, this.y);
          ctx.lineTo(x + 20, this.y + this.height);
          ctx.fill();
        }
      } else {
        ctx.fillStyle = this.active ? "#8f4641" : "#42545a";
        ctx.fillRect(this.x, this.y, this.width, this.height);
        ctx.fillStyle = "#d5a26d";
        for (let x = this.x + 8; x < this.x + this.width; x += 18) {
          ctx.fillRect(x, this.y + 4, 8, this.height - 8);
        }
      }
      ctx.restore();
    }
  }

  class LavaPit extends CrusherTrap {
    constructor(x, y, width, height) {
      super(x, y, width, height, "lava");
      this.phase = Math.random() * Math.PI * 2;
    }

    update(dt, now, enemies) {
      this.phase += dt * 3;
      for (const enemy of enemies) {
        const overlaps = enemy.x + enemy.radius > this.x && enemy.x - enemy.radius < this.x + this.width &&
          enemy.y + enemy.radius > this.y && enemy.y - enemy.radius < this.y + this.height;
        if (overlaps && (enemy.thrown || enemy.magnetized)) {
          enemy.defeated = true;
          enemy.defeatedByHazard = true;
        }
      }
    }

    render(ctx) {
      ctx.save();
      ctx.fillStyle = "#281b20";
      ctx.fillRect(this.x - 6, this.y - 6, this.width + 12, this.height + 12);
      const gradient = ctx.createLinearGradient(this.x, this.y, this.x + this.width, this.y + this.height);
      gradient.addColorStop(0, "#ffb344");
      gradient.addColorStop(0.5, "#ef5432");
      gradient.addColorStop(1, "#9d2b37");
      ctx.fillStyle = gradient;
      ctx.fillRect(this.x, this.y, this.width, this.height);
      ctx.globalAlpha = 0.3 + Math.sin(this.phase) * 0.15;
      ctx.fillStyle = "#ffe28a";
      ctx.fillRect(this.x + 12, this.y + this.height * 0.46, this.width - 24, 4);
      ctx.restore();
    }
  }

  class TrainCar {
    constructor(x, y, width, height, index) {
      this.x = x;
      this.baseY = y;
      this.y = y;
      this.width = width;
      this.height = height;
      this.index = index;
    }

    update(now) {
      this.y = this.baseY + Math.sin(now * 0.8 + this.index) * 5;
    }

    render(ctx) {
      ctx.save();
      ctx.fillStyle = "rgba(49, 64, 71, .35)";
      ctx.strokeStyle = "#526971";
      ctx.lineWidth = 2;
      ctx.fillRect(this.x, this.y, this.width, this.height);
      ctx.strokeRect(this.x, this.y, this.width, this.height);
      for (let x = this.x + 20; x < this.x + this.width; x += 74) {
        ctx.strokeStyle = "rgba(147, 168, 171, .18)";
        ctx.beginPath();
        ctx.moveTo(x, this.y + 8);
        ctx.lineTo(x, this.y + this.height - 8);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  class Player {
    constructor() {
      this.x = WIDTH / 2;
      this.y = HEIGHT / 2;
      this.vx = 0;
      this.vy = 0;
      this.radius = 18;
      this.speed = 235;
      this.aim = 0;
      this.energy = 100;
      this.maxEnergy = 100;
      this.health = 100;
    }

    update(dt, keys, mouse) {
      let ax = 0;
      let ay = 0;
      if (keys.has("KeyA") || keys.has("ArrowLeft")) ax -= 1;
      if (keys.has("KeyD") || keys.has("ArrowRight")) ax += 1;
      if (keys.has("KeyW") || keys.has("ArrowUp")) ay -= 1;
      if (keys.has("KeyS") || keys.has("ArrowDown")) ay += 1;
      const inputLength = Math.hypot(ax, ay) || 1;
      ax /= inputLength;
      ay /= inputLength;
      this.vx += ax * this.speed * dt;
      this.vy += ay * this.speed * dt;
      const damping = Math.pow(0.0007, dt);
      this.vx *= damping;
      this.vy *= damping;
      const maxSpeed = this.speed;
      const speed = Math.hypot(this.vx, this.vy);
      if (speed > maxSpeed) {
        this.vx = (this.vx / speed) * maxSpeed;
        this.vy = (this.vy / speed) * maxSpeed;
      }
      this.x = clamp(this.x + this.vx * dt, this.radius + 12, WIDTH - this.radius - 12);
      this.y = clamp(this.y + this.vy * dt, this.radius + 12, HEIGHT - this.radius - 12);
      this.aim = Math.atan2(mouse.y - this.y, mouse.x - this.x);
    }

    render(ctx) {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.aim);
      ctx.fillStyle = "#183640";
      ctx.strokeStyle = "#7debf3";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#d5faff";
      ctx.fillRect(7, -5, 19, 10);
      ctx.fillStyle = "#28d4e5";
      ctx.fillRect(18, -4, 8, 8);
      ctx.restore();
    }
  }

  class AudioSynth {
    constructor() {
      this.context = null;
    }

    start() {
      const AudioContextType = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextType) return;
      if (!this.context) this.context = new AudioContextType();
      if (this.context.state === "suspended") this.context.resume();
    }

    tone(frequency, duration, volume, waveform = "sine") {
      if (!this.context) return;
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      const now = this.context.currentTime;
      oscillator.type = waveform;
      oscillator.frequency.setValueAtTime(frequency, now);
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(30, frequency * 0.62), now + duration);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      oscillator.connect(gain);
      gain.connect(this.context.destination);
      oscillator.start(now);
      oscillator.stop(now + duration);
    }

    pull(count) { this.tone(80 + count * 18, 0.16, 0.035, "triangle"); }
    launch() { this.tone(420, 0.28, 0.07, "sawtooth"); }
    impact() { this.tone(125, 0.12, 0.09, "square"); }
    zap() { this.tone(760, 0.2, 0.05, "sawtooth"); }
  }

  class SpatialGrid {
    constructor(cellSize = 96) {
      this.cellSize = cellSize;
      this.cells = new Map();
    }

    insert(entity) {
      const key = `${Math.floor(entity.x / this.cellSize)},${Math.floor(entity.y / this.cellSize)}`;
      if (!this.cells.has(key)) this.cells.set(key, []);
      this.cells.get(key).push(entity);
    }

    query(entity, range = this.cellSize) {
      const left = Math.floor((entity.x - range) / this.cellSize);
      const right = Math.floor((entity.x + range) / this.cellSize);
      const top = Math.floor((entity.y - range) / this.cellSize);
      const bottom = Math.floor((entity.y + range) / this.cellSize);
      const matches = new Set();
      for (let x = left; x <= right; x += 1) {
        for (let y = top; y <= bottom; y += 1) {
          for (const entityAtCell of this.cells.get(`${x},${y}`) || []) matches.add(entityAtCell);
        }
      }
      return matches;
    }
  }

  class Game {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.audio = new AudioSynth();
      this.state = State.MENU;
      this.time = 0;
      this.lastFrame = 0;
      this.keys = new Set();
      this.mouse = { x: WIDTH / 2 + 100, y: HEIGHT / 2 };
      this.player = new Player();
      this.pullHeld = false;
      this.repelHeld = false;
      this.orbiting = [];
      this.orbitCapacity = 3;
      this.pullRange = 220;
      this.rechargeRate = 10;
      this.explosiveRepel = false;
      this.pickups = [];
      this.kills = 0;
      this.levels = LEVEL_DATA;
      this.levelIndex = 0;
      this.waveIndex = 0;
      this.waveDelay = 0;
      this.wavePending = false;
      this.waveBannerTimer = 0;
      this.objects = [];
      this.enemies = [];
      this.projectiles = [];
      this.hazards = [];
      this.trainCars = [];
      this.explosions = [];
      this.empFields = [];
      this.bossShockwaves = [];
      this.sparks = [];
      this.sparkPool = [];
      this.popups = [];
      this.hitStop = 0;
      this.shakeAmount = 0;
      this.meleeCooldown = 0;
      this.meleeFlash = 0;
      this.pulseCooldown = 0;
      this.pulseFlash = 0;
      this.score = 0;
      this.shotsFired = 0;
      this.successfulHits = 0;
      this.hazardKills = 0;
      this.combo = 0;
      this.comboTimer = 0;
      this.bestCombo = 0;
      this.unlockedLevels = new Set([0]);
      this.levelScores = {};
      this.upgradeSelection = { wide: false, orbit: false, recharge: false, blast: false };
      this.loadProgress();
      this.loadLevel(0);
      this.frame = this.frame.bind(this);
      window.addEventListener("keydown", (event) => {
        this.keys.add(event.code);
        if (event.code.startsWith("Arrow")) event.preventDefault();
        if (event.code === "Space" && this.state === State.PLAYING) {
          event.preventDefault();
          this.meleeAttack();
        }
        if ((event.code === "KeyE" || event.code === "ShiftLeft" || event.code === "ShiftRight") &&
            this.state === State.PLAYING) this.polarityPulse();
        if (event.code === "KeyL" &&
            (this.state === State.MENU || this.state === State.GAME_OVER || this.state === State.LEVEL_CLEAR)) {
          this.state = State.LEVEL_SELECT;
        }
        if (event.code === "Escape") {
          if (this.state === State.PLAYING) this.state = State.PAUSED;
          else if (this.state === State.PAUSED) this.state = State.PLAYING;
          else if (this.state === State.LEVEL_SELECT) this.state = State.MENU;
        }
      });
      window.addEventListener("keyup", (event) => this.keys.delete(event.code));
      this.canvas.addEventListener("pointermove", (event) => {
        const bounds = this.canvas.getBoundingClientRect();
        this.mouse.x = ((event.clientX - bounds.left) / bounds.width) * WIDTH;
        this.mouse.y = ((event.clientY - bounds.top) / bounds.height) * HEIGHT;
      });
      this.canvas.addEventListener("pointerdown", (event) => {
        if (event.button === 0) {
          this.pullHeld = true;
          if (this.state === State.PLAYING) this.audio.pull(this.orbiting.length);
        }
        if (event.button === 2) {
          this.repelHeld = true;
          this.launchObjects();
        }
      });
      window.addEventListener("pointerup", (event) => {
        if (event.button === 0) {
          if (this.pullHeld) this.launchObjects();
          this.pullHeld = false;
        }
        if (event.button === 2) this.repelHeld = false;
      });
      this.canvas.addEventListener("contextmenu", (event) => event.preventDefault());
      this.canvas.addEventListener("click", (event) => {
        this.audio.start();
        if (this.state === State.MENU) {
          const bounds = this.canvas.getBoundingClientRect();
          const clickY = ((event.clientY - bounds.top) / bounds.height) * HEIGHT;
          if (clickY > HEIGHT * 0.58) {
            this.state = State.LEVEL_SELECT;
          } else {
            this.state = State.PLAYING;
          }
        } else if (this.state === State.LEVEL_SELECT) {
          const bounds = this.canvas.getBoundingClientRect();
          const x = ((event.clientX - bounds.left) / bounds.width) * WIDTH;
          const y = ((event.clientY - bounds.top) / bounds.height) * HEIGHT;
          if (x < 120 || x >= 120 + 5 * 144 || y < 155 || y >= 155 + 2 * 135) return;
          const column = clamp(Math.floor((x - 120) / 144), 0, 4);
          const row = clamp(Math.floor((y - 155) / 135), 0, 1);
          const levelIndex = row * 5 + column;
          if (this.unlockedLevels.has(levelIndex)) {
            this.loadLevel(levelIndex);
            this.state = State.PLAYING;
          }
        } else if (this.state === State.PAUSED) {
          this.state = State.PLAYING;
        } else if (this.state === State.GAME_OVER) {
          this.loadLevel(this.levelIndex);
          this.state = State.PLAYING;
        } else if (this.state === State.LEVEL_CLEAR) {
          this.state = State.LEVEL_SELECT;
        }
      });
    }

    loadProgress() {
      if (!window.localStorage) return;
      const raw = window.localStorage.getItem("magnet-fighter-progress");
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (!saved || !Array.isArray(saved.unlockedLevels) || !saved.levelScores ||
          typeof saved.levelScores !== "object" || Array.isArray(saved.levelScores) ||
          !saved.upgradeSelection || typeof saved.upgradeSelection !== "object") {
        throw new Error("Saved Magnet Fighter progress has an invalid format.");
      }
      this.unlockedLevels = new Set([0, ...saved.unlockedLevels.filter((index) =>
        Number.isInteger(index) && index >= 0 && index < this.levels.length)]);
      this.levelScores = saved.levelScores;
      this.upgradeSelection = {
        wide: saved.upgradeSelection.wide === true,
        orbit: saved.upgradeSelection.orbit === true,
        recharge: saved.upgradeSelection.recharge === true,
        blast: saved.upgradeSelection.blast === true
      };
      this.pullRange = this.upgradeSelection.wide ? 250 : 220;
      this.orbitCapacity = this.upgradeSelection.orbit ? 5 : 3;
      this.rechargeRate = this.upgradeSelection.recharge ? 15 : 10;
      this.explosiveRepel = this.upgradeSelection.blast;
    }

    saveProgress() {
      if (!window.localStorage) return;
      window.localStorage.setItem("magnet-fighter-progress", JSON.stringify({
        unlockedLevels: Array.from(this.unlockedLevels),
        levelScores: this.levelScores,
        upgradeSelection: this.upgradeSelection
      }));
    }

    createEnemy(type, x, y) {
      let enemy;
      if (type === "drone") enemy = new ScrapDrone(x, y);
      else if (type === "shield") enemy = new RiotShieldBot(x, y);
      else if (type === "golem") enemy = new StoneGolem(x, y);
      else if (type === "colossus") enemy = new ScrapColossus(x, y);
      else if (type === "sniper") enemy = new RailgunSniper(x, y);
      else if (type === "sovereign") enemy = new PolaritySovereign(x, y);
      if (type === "leech") {
        enemy = new PolarityLeech(x, y);
        if (this.levelIndex === 7) enemy.jamRadius = 178;
      }
      if (!enemy) throw new Error(`Unknown enemy type: ${type}`);
      const difficulty = 1 + this.levelIndex * 0.07 + this.waveIndex * 0.05;
      enemy.hp = Math.ceil(enemy.hp * difficulty);
      enemy.maxHp = enemy.hp;
      return enemy;
    }

    createObject(type, x, y) {
      if (type === "crate") return new PhysicsObject(x, y);
      if (type === "anchor") return new PhysicsObject(x, y, {
        name: "heavy anchor", magneticMass: 2, mass: 3, radius: 22, color: "#697d85"
      });
      if (type === "barrel") return new ExplosiveBarrel(x, y);
      if (type === "battery") return new EMPBattery(x, y);
      if (type === "generator") return new GeneratorPylon(x, y);
      throw new Error(`Unknown object type: ${type}`);
    }

    createHazard(config) {
      const [type, x, y, width, height] = config;
      if (type === "tesla") return new TeslaCoil(x, y);
      if (type === "lava") return new LavaPit(x, y, width, height);
      if (type === "crusher" || type === "spikes") return new CrusherTrap(x, y, width, height, type);
      throw new Error(`Unknown hazard type: ${type}`);
    }

    loadLevel(index) {
      if (!Number.isInteger(index) || index < 0 || index >= this.levels.length) {
        throw new RangeError(`Level index out of range: ${index}`);
      }
      this.levelIndex = index;
      this.waveIndex = 0;
      this.score = 0;
      this.shotsFired = 0;
      this.successfulHits = 0;
      this.hazardKills = 0;
      this.combo = 0;
      this.bestCombo = 0;
      this.tutorialTimer = index === 0 ? 30 : 0;
      this.player.health = 100;
      this.player.energy = this.player.maxEnergy;
      this.launchSpeed = 690 + index * 12;
      this.player.x = WIDTH / 2;
      this.player.y = HEIGHT / 2;
      this.player.vx = 0;
      this.player.vy = 0;
      this.orbiting = [];
      this.pullHeld = false;
      this.repelHeld = false;
      this.pickups = [];
      this.explosions = [];
      this.empFields = [];
      this.bossShockwaves = [];
      this.sparks = [];
      this.popups = [];
      this.hitStop = 0;
      this.shakeAmount = 0;
      this.meleeCooldown = 0;
      this.meleeFlash = 0;
      this.pulseCooldown = 0;
      this.pulseFlash = 0;
      const level = this.levels[index];
      this.objects = level.objects.map(([type, x, y]) => this.createObject(type, x, y));
      this.hazards = level.hazards.map((hazard) => this.createHazard(hazard));
      this.trainCars = (level.trainCars || []).map((car, index) => new TrainCar(...car, index));
      this.enemies = [];
      this.projectiles = [];
      this.spawnWave();
    }

    spawnWave() {
      const wave = this.levels[this.levelIndex].waves[this.waveIndex];
      const spawnPoints = [[780, 110], [790, 420], [180, 110], [180, 420], [480, 90], [480, 440]];
      for (let index = 0; index < wave.length; index += 1) {
        const [x, y] = spawnPoints[index % spawnPoints.length];
        const enemy = this.createEnemy(wave[index], x, y);
        this.enemies.push(enemy);
        if (enemy.type === "sovereign") enemy.generators = this.objects.filter((object) => object.isGenerator);
        if (enemy.shield) this.objects.push(enemy.shield);
        if (enemy.plates) this.objects.push(...enemy.plates);
      }
      this.wavePending = false;
      this.waveDelay = 0;
      this.waveBannerTimer = 2.4;
    }

    frame(timestamp) {
      const elapsed = this.lastFrame ? (timestamp - this.lastFrame) / 1000 : 0;
      const dt = Math.min(Math.max(elapsed, 0), 1 / 30);
      this.lastFrame = timestamp;
      this.hitStop = Math.max(0, this.hitStop - dt);
      this.shakeAmount = Math.max(0, this.shakeAmount - dt * 30);
      const activeSparks = [];
      for (const spark of this.sparks) {
        spark.life -= dt;
        spark.x += spark.vx * dt;
        spark.y += spark.vy * dt;
        spark.vx *= 0.94;
        spark.vy *= 0.94;
        if (spark.life > 0) activeSparks.push(spark);
        else this.sparkPool.push(spark);
      }
      this.sparks = activeSparks;
      this.popups = this.popups.filter((popup) => {
        popup.life -= dt;
        popup.y -= dt * 26;
        return popup.life > 0;
      });
      this.explosions = this.explosions.filter((effect) => {
        effect.life -= dt;
        return effect.life > 0;
      });
      this.empFields = this.empFields.filter((field) => {
        field.life -= dt;
        return field.life > 0;
      });
      this.bossShockwaves = this.bossShockwaves.filter((wave) => {
        wave.life -= dt;
        return wave.life > 0;
      });
      this.update(this.hitStop > 0 ? 0 : dt);
      this.render();
      requestAnimationFrame(this.frame);
    }

    update(dt) {
      if (this.state !== State.PLAYING) return;
      this.time += dt;
      this.waveBannerTimer = Math.max(0, this.waveBannerTimer - dt);
      if (this.pullHeld && this.player.energy > 0 && !this.isJammed()) {
        this.player.energy = Math.max(0, this.player.energy - dt * (18 + this.levelIndex * 0.7 + this.orbiting.length * 3));
      } else {
        const balancedRecharge = Math.max(6, this.rechargeRate - this.levelIndex * 0.25);
        this.player.energy = Math.min(this.player.maxEnergy, this.player.energy + dt * balancedRecharge);
      }
      this.meleeCooldown = Math.max(0, this.meleeCooldown - dt);
      this.meleeFlash = Math.max(0, this.meleeFlash - dt);
      this.pulseCooldown = Math.max(0, this.pulseCooldown - dt);
      this.pulseFlash = Math.max(0, this.pulseFlash - dt);
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer === 0) this.combo = 0;
      this.tutorialTimer = Math.max(0, this.tutorialTimer - dt);
      this.player.update(dt, this.keys, this.mouse);
      for (const trainCar of this.trainCars) trainCar.update(this.time);
      this.grappleTarget = null;
      this.orbiting = this.orbiting.filter((object) => this.objects.includes(object) || this.enemies.includes(object));
      this.orbiting.forEach((object, index) => {
        const angle = this.player.aim + (index * Math.PI * 2) / Math.max(1, this.orbiting.length) + this.time * 2.4;
        const orbitRadius = 52;
        object.x = this.player.x + Math.cos(angle) * orbitRadius;
        object.y = this.player.y + Math.sin(angle) * orbitRadius;
        object.vx = this.player.vx;
        object.vy = this.player.vy;
      });
      for (const object of this.objects) {
        object.magnetized = false;
        if (object.attached && object.owner && this.pullHeld && this.player.energy > 0 && !this.isJammed() && this.isInMagneticCone(object)) {
          if (object.owner.type === "colossus") {
            object.owner.platesRemaining = Math.max(0, object.owner.platesRemaining - 1);
            if (object.owner.platesRemaining === 0 && !object.owner.coreTransitioned) {
              object.owner.coreTransitioned = true;
              this.triggerBossShockwave(object.owner.x, object.owner.y, "#ffc66b");
            }
          }
          else object.owner.shield = null;
          object.attached = false;
          object.owner = null;
        }
        if (object.attached && object.owner) {
          const angle = object.owner.type === "colossus"
            ? object.owner.rotation + object.plateIndex * Math.PI / 2
            : Math.atan2(this.player.y - object.owner.y, this.player.x - object.owner.x);
          const offset = object.owner.type === "colossus" ? 44 : 24;
          object.x = object.owner.x + Math.cos(angle) * offset;
          object.y = object.owner.y + Math.sin(angle) * offset;
          continue;
        }
        if (object.held) continue;
        if (this.pullHeld && this.player.energy > 0 && !this.isJammed() && object.magneticMass === 2 && this.isInMagneticCone(object) && !this.grappleTarget) {
          const dx = object.x - this.player.x;
          const dy = object.y - this.player.y;
          const distance = Math.hypot(dx, dy) || 1;
          this.player.vx += (dx / distance) * 1080 * dt;
          this.player.vy += (dy / distance) * 1080 * dt;
          object.magnetized = true;
          this.grappleTarget = object;
          continue;
        }
        if (this.pullHeld && this.player.energy > 0 && !this.isJammed() && object.magneticMass === 1 && this.isInMagneticCone(object)) {
          const anchorX = this.player.x + Math.cos(this.player.aim) * 62;
          const anchorY = this.player.y + Math.sin(this.player.aim) * 62;
          const dx = anchorX - object.x;
          const dy = anchorY - object.y;
          const distance = Math.hypot(dx, dy) || 1;
          const force = Math.min(1150, distance * 10) / object.mass;
          object.vx += (dx / distance) * force * dt;
          object.vy += (dy / distance) * force * dt;
          object.magnetized = true;
          if (distance < 30 && this.orbiting.length < this.orbitCapacity) {
            object.held = true;
            this.orbiting.push(object);
          }
        }
        object.update(dt);
        const hitX = clamp(object.x, object.radius + 6, WIDTH - object.radius - 6);
        const hitY = clamp(object.y, object.radius + 6, HEIGHT - object.radius - 6);
        if (hitX !== object.x) object.vx = -object.vx * 0.62;
        if (hitY !== object.y) object.vy = -object.vy * 0.62;
        object.x = hitX;
        object.y = hitY;
      }
      for (const enemy of this.enemies) {
        enemy.magnetized = false;
        if (enemy.held) continue;
        if (this.pullHeld && this.player.energy > 0 && !this.isJammed() && enemy.magneticMass === 1 && this.isInMagneticCone(enemy)) {
          const anchorX = this.player.x + Math.cos(this.player.aim) * 62;
          const anchorY = this.player.y + Math.sin(this.player.aim) * 62;
          const dx = anchorX - enemy.x;
          const dy = anchorY - enemy.y;
          const distance = Math.hypot(dx, dy) || 1;
          const force = Math.min(1150, distance * 10) / enemy.mass;
          enemy.vx += (dx / distance) * force * dt;
          enemy.vy += (dy / distance) * force * dt;
          enemy.magnetized = true;
          if (distance < 30 && this.orbiting.length < this.orbitCapacity) {
            enemy.held = true;
            this.orbiting.push(enemy);
          }
        } else {
          if (enemy.think) {
            enemy.think(this.player, dt, (projectile) => this.projectiles.push(projectile), this.objects);
            if (enemy.polarityChanged) {
              this.triggerBossShockwave(enemy.x, enemy.y, "#ff6d9a");
              enemy.polarityChanged = false;
            }
          }
          else enemy.chase(this.player, dt);
        }
        enemy.updateEnemy(dt);
        const atWall = enemy.x < enemy.radius + 6 || enemy.x > WIDTH - enemy.radius - 6 ||
          enemy.y < enemy.radius + 6 || enemy.y > HEIGHT - enemy.radius - 6;
        if (atWall && enemy.magnetized && Math.hypot(enemy.vx, enemy.vy) > 160) {
          const speed = Math.hypot(enemy.vx, enemy.vy);
          enemy.takeDamage(clamp(speed * enemy.mass / 320, 1, 5));
          enemy.vx *= -0.5;
          enemy.vy *= -0.5;
        }
        enemy.x = clamp(enemy.x, enemy.radius + 6, WIDTH - enemy.radius - 6);
        enemy.y = clamp(enemy.y, enemy.radius + 6, HEIGHT - enemy.radius - 6);
      }
      this.updateProjectiles(dt);
      for (const hazard of this.hazards) hazard.update(dt, this.time, this.enemies);
      for (const pickup of this.pickups) {
        pickup.life -= dt;
        if (Math.hypot(pickup.x - this.player.x, pickup.y - this.player.y) < this.player.radius + 16) {
          this.applyUpgrade(pickup);
          pickup.life = 0;
        }
      }
      this.pickups = this.pickups.filter((pickup) => pickup.life > 0);
      this.resolveEnemyImpacts();
      this.resolveObjectCollisions();
      if (this.enemies.length === 0) {
        if (!this.wavePending) {
          this.wavePending = true;
          this.waveDelay = 0.9;
        } else {
          this.waveDelay -= dt;
          if (this.waveDelay <= 0) {
            if (this.waveIndex + 1 < this.levels[this.levelIndex].waves.length) {
              this.waveIndex += 1;
              this.spawnWave();
            } else {
              this.state = State.LEVEL_CLEAR;
              const previousRecord = this.levelScores[this.levelIndex] || { score: 0, combo: 0 };
              this.levelScores[this.levelIndex] = {
                score: Math.max(previousRecord.score || 0, this.score),
                combo: Math.max(previousRecord.combo || 0, this.bestCombo)
              };
              this.unlockedLevels.add(Math.min(this.levels.length - 1, this.levelIndex + 1));
              this.saveProgress();
            }
          }
        }
      }
    }

    updateProjectiles(dt) {
      for (const projectile of this.projectiles) {
        if (projectile.owner === "enemy" && this.pullHeld && this.player.energy > 0 && !this.isJammed() &&
            this.isInMagneticCone(projectile)) {
          const speed = Math.max(560, Math.hypot(projectile.vx, projectile.vy) * 2);
          projectile.owner = "player";
          projectile.vx = Math.cos(this.player.aim) * speed;
          projectile.vy = Math.sin(this.player.aim) * speed;
          this.player.energy = Math.max(0, this.player.energy - 5);
        }
        projectile.update(dt);
        if (projectile.owner === "player") {
          const target = this.enemies.find((enemy) => Math.hypot(enemy.x - projectile.x, enemy.y - projectile.y) < enemy.radius);
          if (target) {
            target.takeDamage(3, projectile.vx * 0.2, projectile.vy * 0.2);
            projectile.removed = true;
          }
        } else if (Math.hypot(this.player.x - projectile.x, this.player.y - projectile.y) < this.player.radius + projectile.radius) {
          this.player.health = Math.max(0, this.player.health - 12);
          projectile.removed = true;
          if (this.player.health === 0) this.state = State.GAME_OVER;
        }
        if (projectile.x < 0 || projectile.x > WIDTH || projectile.y < 0 || projectile.y > HEIGHT) {
          projectile.removed = true;
        }
      }
      this.projectiles = this.projectiles.filter((projectile) => !projectile.removed);
    }

    resolveEnemyImpacts() {
      const previousEnemyCount = this.enemies.length;
      const enemyGrid = new SpatialGrid(96);
      for (const enemy of this.enemies) enemyGrid.insert(enemy);
      for (const object of this.objects) {
        if (object.isGenerator || !object.thrown || Math.hypot(object.vx, object.vy) < 180) continue;
        const nearbyEnemies = Array.from(enemyGrid.query(object, 150));
        if ((object.explosive || object.explosiveRepel) && !object.exploded && nearbyEnemies.some((enemy) =>
          Math.hypot(enemy.x - object.x, enemy.y - object.y) <= enemy.radius + object.radius)) {
          this.detonate(object);
          continue;
        }
        const speed = Math.hypot(object.vx, object.vy);
        const damage = clamp(speed * object.mass / 230, 1, 8);
        const generator = this.objects.find((pylon) => pylon.isGenerator && !pylon.destroyed &&
          !object.hitEnemies.has(pylon) && Math.hypot(pylon.x - object.x, pylon.y - object.y) <= pylon.radius + object.radius);
        if (generator) {
          generator.takeDamage(damage);
          object.hitEnemies.add(generator);
          this.triggerImpact(object.x, object.y, object.vx, object.vy);
          this.popups.push({ x: generator.x, y: generator.y - generator.radius, text: `-${Math.ceil(damage)}`, life: 0.8, maxLife: 0.8 });
          continue;
        }
        for (const enemy of nearbyEnemies) {
          if (enemy.defeated || object.hitEnemies.has(enemy)) continue;
          const dx = enemy.x - object.x;
          const dy = enemy.y - object.y;
          if (Math.hypot(dx, dy) > enemy.radius + object.radius) continue;
          if (object.empBattery) {
            this.activateEMP(object);
            break;
          }
          if (enemy.type === "golem" && enemy.armor > 0) {
            enemy.armor = Math.max(0, enemy.armor - damage);
            enemy.flash = 0.14;
          } else {
            enemy.takeDamage(damage, object.vx * 0.6, object.vy * 0.6);
          }
          this.triggerImpact(object.x, object.y, object.vx, object.vy);
          this.popups.push({ x: enemy.x, y: enemy.y - enemy.radius, text: `-${Math.ceil(damage)}`, life: 0.8, maxLife: 0.8 });
          this.recharge(6);
          this.awardCombo(100);
          this.successfulHits += 1;
          object.hitEnemies.add(enemy);
        }
      }
      this.objects = this.objects.filter((object) => !object.removed);
      const defeatedEnemies = this.enemies.filter((enemy) => enemy.defeated);
      for (const enemy of defeatedEnemies) {
        if (enemy.shield) {
          enemy.shield.attached = false;
          enemy.shield.owner = null;
        }
        for (const plate of enemy.plates || []) {
          plate.attached = false;
          plate.owner = null;
        }
      }
      this.enemies = this.enemies.filter((enemy) => !enemy.defeated);
      if (this.enemies.length < previousEnemyCount) {
        const defeated = previousEnemyCount - this.enemies.length;
        this.recharge(defeated * 14);
        this.hazardKills += defeatedEnemies.filter((enemy) => enemy.defeatedByHazard).length;
        for (const enemy of defeatedEnemies) {
          this.kills += 1;
          this.awardCombo(250);
          if (this.kills % 2 === 0) this.pickups.push(new UpgradePickup(enemy.x, enemy.y, ["wide", "orbit", "recharge", "blast"][(this.kills / 2 - 1) % 4]));
        }
      }
    }

    applyUpgrade(pickup) {
      if (pickup.type === "wide") {
        this.pullRange = 250;
        this.upgradeSelection.wide = true;
      }
      if (pickup.type === "orbit") {
        this.orbitCapacity = 5;
        this.upgradeSelection.orbit = true;
      }
      if (pickup.type === "recharge") {
        this.rechargeRate = 15;
        this.upgradeSelection.recharge = true;
      }
      if (pickup.type === "blast") {
        this.explosiveRepel = true;
        this.upgradeSelection.blast = true;
      }
      this.player.energy = Math.min(this.player.maxEnergy, this.player.energy + 25);
      this.saveProgress();
    }

    awardCombo(points) {
      this.combo += 1;
      this.bestCombo = Math.max(this.bestCombo, this.combo);
      this.comboTimer = 4;
      const multiplier = Math.min(8, 1 + Math.floor((this.combo - 1) / 2));
      this.score += points * multiplier;
      this.popups.push({
        x: this.player.x,
        y: this.player.y - 36,
        text: `+${points * multiplier}  x${multiplier}`,
        life: 0.75,
        maxLife: 0.75
      });
    }

    activateEMP(battery) {
      const radius = 175;
      for (const enemy of this.enemies) {
        if (enemy.type === "golem" || Math.hypot(enemy.x - battery.x, enemy.y - battery.y) > radius) continue;
        enemy.stun = Math.max(enemy.stun, 3);
      }
      battery.removed = true;
      this.empFields.push({ x: battery.x, y: battery.y, radius, life: 3, maxLife: 3 });
      this.awardCombo(150);
    }

    triggerBossShockwave(x, y, color) {
      this.bossShockwaves.push({ x, y, color, life: 0.65, maxLife: 0.65, radius: 190 });
    }

    recharge(amount) {
      this.player.energy = Math.min(this.player.maxEnergy, this.player.energy + amount);
    }

    triggerImpact(x, y, vx, vy) {
      const impactSpeed = Math.hypot(vx, vy) || 1;
      this.hitStop = Math.max(this.hitStop, 0.045);
      this.audio.impact();
      this.shakeAmount = Math.min(12, 4 + impactSpeed / 140);
      for (let index = 0; index < 9; index += 1) {
        const angle = Math.atan2(vy, vx) + (Math.random() - 0.5) * 2.4;
        const sparkSpeed = 80 + Math.random() * 260;
        const spark = this.sparkPool.pop() || {};
        Object.assign(spark, {
          x, y,
          vx: Math.cos(angle) * sparkSpeed,
          vy: Math.sin(angle) * sparkSpeed,
          life: 0.16 + Math.random() * 0.2
        });
        this.sparks.push(spark);
      }
    }

    detonate(barrel) {
      barrel.exploded = true;
      barrel.removed = true;
      const blastRadius = 132;
      for (const enemy of this.enemies) {
        const dx = enemy.x - barrel.x;
        const dy = enemy.y - barrel.y;
        const distance = Math.hypot(dx, dy);
        if (distance > blastRadius) continue;
        const falloff = 1 - distance / blastRadius;
        const strength = distance || 1;
        enemy.takeDamage(2 + falloff * 5, (dx / strength) * 280 * falloff, (dy / strength) * 280 * falloff);
      }
      for (const object of this.objects) {
        if (object === barrel || object.held) continue;
        const dx = object.x - barrel.x;
        const dy = object.y - barrel.y;
        const distance = Math.hypot(dx, dy);
        if (distance >= blastRadius) continue;
        const strength = distance || 1;
        const impulse = 240 * (1 - distance / blastRadius);
        object.vx += (dx / strength) * impulse;
        object.vy += (dy / strength) * impulse;
      }
      this.explosions.push({ x: barrel.x, y: barrel.y, life: 0.42, maxLife: 0.42, radius: blastRadius });
    }

    resolveObjectCollisions() {
      const grid = new SpatialGrid();
      const objectIndexes = new Map(this.objects.map((object, index) => [object, index]));
      for (const object of this.objects) {
        if (!object.held && !object.attached && !object.removed) grid.insert(object);
      }
      for (let i = 0; i < this.objects.length; i += 1) {
        const first = this.objects[i];
        if (first.held || first.attached) continue;
        for (const second of grid.query(first)) {
          const j = objectIndexes.get(second);
          if (j <= i) continue;
          if (second.held || second.attached) continue;
          if (Math.abs(second.x - first.x) >= first.radius + second.radius ||
              Math.abs(second.y - first.y) >= first.radius + second.radius) continue;
          let dx = second.x - first.x;
          let dy = second.y - first.y;
          let distance = Math.hypot(dx, dy);
          const minimumDistance = first.radius + second.radius;
          if (distance >= minimumDistance) continue;
          if (distance === 0) {
            dx = 1;
            dy = 0;
            distance = 1;
          }
          const nx = dx / distance;
          const ny = dy / distance;
          const overlap = minimumDistance - distance;
          const totalMass = first.mass + second.mass;
          first.x -= nx * overlap * (second.mass / totalMass);
          first.y -= ny * overlap * (second.mass / totalMass);
          second.x += nx * overlap * (first.mass / totalMass);
          second.y += ny * overlap * (first.mass / totalMass);
          const relativeSpeed = (second.vx - first.vx) * nx + (second.vy - first.vy) * ny;
          if (relativeSpeed >= 0) continue;
          const restitution = first.thrown || second.thrown ? 0.68 : 0.28;
          const impulse = (-(1 + restitution) * relativeSpeed) / (1 / first.mass + 1 / second.mass);
          first.vx -= (impulse * nx) / first.mass;
          first.vy -= (impulse * ny) / first.mass;
          second.vx += (impulse * nx) / second.mass;
          second.vy += (impulse * ny) / second.mass;
        }
      }
    }

    isJammed() {
      return this.enemies.some((enemy) => enemy.type === "leech" && !enemy.defeated &&
        Math.hypot(enemy.x - this.player.x, enemy.y - this.player.y) < enemy.jamRadius);
    }

    isInMagneticCone(object) {
      const dx = object.x - this.player.x;
      const dy = object.y - this.player.y;
      const distance = Math.hypot(dx, dy);
      if (distance > this.pullRange) return false;
      const angle = Math.atan2(dy, dx);
      return Math.abs(Math.atan2(Math.sin(angle - this.player.aim), Math.cos(angle - this.player.aim))) < 0.62;
    }

    launchObjects() {
      if (this.orbiting.length === 0) return;
      this.audio.launch();
      const directionX = Math.cos(this.player.aim);
      const directionY = Math.sin(this.player.aim);
      for (const object of this.orbiting) {
        object.held = false;
        object.thrown = true;
        object.kineticImpact = true;
        object.hitEnemies = new Set();
        object.explosiveRepel = this.explosiveRepel;
        object.vx = directionX * this.launchSpeed + this.player.vx * 0.35;
        object.vy = directionY * this.launchSpeed + this.player.vy * 0.35;
      }
      this.shotsFired += this.orbiting.length;
      this.orbiting = [];
    }

    meleeAttack() {
      if (this.meleeCooldown > 0) return;
      this.meleeCooldown = 0.55;
      this.meleeFlash = 0.18;
      for (const enemy of this.enemies) {
        const dx = enemy.x - this.player.x;
        const dy = enemy.y - this.player.y;
        const distance = Math.hypot(dx, dy);
        if (distance > 92) continue;
        enemy.takeDamage(2, (dx / (distance || 1)) * 260, (dy / (distance || 1)) * 260);
      }
      for (const object of this.objects) {
        const dx = object.x - this.player.x;
        const dy = object.y - this.player.y;
        const distance = Math.hypot(dx, dy);
        if (distance > 92 || object.held) continue;
        const direction = distance || 1;
        object.vx += (dx / direction) * 430;
        object.vy += (dy / direction) * 430;
        object.thrown = true;
      }
    }

    polarityPulse() {
      if (this.pulseCooldown > 0 || this.player.energy < 25) return;
      this.player.energy -= 25;
      this.audio.zap();
      this.pulseCooldown = 2.4;
      this.pulseFlash = 0.42;
      for (const object of this.objects) {
        if (object.held || object.attached) continue;
        const dx = object.x - this.player.x;
        const dy = object.y - this.player.y;
        const distance = Math.hypot(dx, dy);
        if (distance > 230) continue;
        const strength = distance || 1;
        object.vx += (dx / strength) * 520;
        object.vy += (dy / strength) * 520;
      }
      for (const enemy of this.enemies) {
        if (enemy.magneticMass !== 1) continue;
        const dx = enemy.x - this.player.x;
        const dy = enemy.y - this.player.y;
        const distance = Math.hypot(dx, dy);
        if (distance > 230) continue;
        const strength = distance || 1;
        enemy.stun = Math.max(enemy.stun, 1.1);
        enemy.vx += (dx / strength) * 380;
        enemy.vy += (dy / strength) * 380;
      }
    }

    render() {
      const ctx = this.ctx;
      ctx.save();
      if (this.shakeAmount > 0) {
        ctx.translate(Math.sin(this.time * 83) * this.shakeAmount, Math.cos(this.time * 71) * this.shakeAmount);
      }
      ctx.fillStyle = "#10171d";
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      ctx.strokeStyle = "rgba(80, 119, 130, .12)";
      ctx.lineWidth = 1;
      for (let x = 0; x <= WIDTH; x += 48) {
        ctx.beginPath();
        for (let y = 0; y <= HEIGHT; y += 12) {
          const dx = x - this.player.x;
          const dy = y - this.player.y;
          const distance = Math.hypot(dx, dy);
          const influence = this.pullHeld && distance < this.pullRange ? (1 - distance / this.pullRange) * 7 : 0;
          const offset = Math.sin(y * 0.025 + this.time * 5) * influence;
          if (y === 0) ctx.moveTo(x + offset, y);
          else ctx.lineTo(x + offset, y);
        }
        ctx.stroke();
      }
      for (let y = 0; y <= HEIGHT; y += 48) {
        ctx.beginPath();
        for (let x = 0; x <= WIDTH; x += 12) {
          const dx = x - this.player.x;
          const dy = y - this.player.y;
          const distance = Math.hypot(dx, dy);
          const influence = this.pullHeld && distance < this.pullRange ? (1 - distance / this.pullRange) * 7 : 0;
          const offset = Math.sin(x * 0.025 + this.time * 5) * influence;
          if (x === 0) ctx.moveTo(x, y + offset);
          else ctx.lineTo(x, y + offset);
        }
        ctx.stroke();
      }
      ctx.strokeStyle = "#273b42";
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, WIDTH - 8, HEIGHT - 8);
      for (const trainCar of this.trainCars) trainCar.render(ctx);

      const fieldColor = this.repelHeld ? "#ff684d" : this.pullHeld ? "#35e7f0" : "#b7d2d7";
      const fieldRadius = this.pullRange;
      ctx.save();
      ctx.translate(this.player.x, this.player.y);
      ctx.rotate(this.player.aim);
      const field = ctx.createRadialGradient(20, 0, 12, 20, 0, fieldRadius);
      field.addColorStop(0, this.repelHeld ? "rgba(255, 104, 77, .2)" : "rgba(53, 231, 240, .17)");
      field.addColorStop(1, "rgba(53, 231, 240, 0)");
      ctx.fillStyle = field;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, fieldRadius, -0.55, 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = `${fieldColor}55`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 0, fieldRadius, -0.55, 0.55);
      ctx.stroke();
      ctx.restore();

      this.renderTethers(ctx);
      for (const object of this.objects) object.render(ctx);
      for (const pickup of this.pickups) pickup.render(ctx, this.time);
      for (const projectile of this.projectiles) projectile.render(ctx);
      for (const enemy of this.enemies) enemy.render(ctx);
      for (const hazard of this.hazards) hazard.render(ctx);
      for (const effect of this.explosions) {
        const progress = 1 - effect.life / effect.maxLife;
        ctx.strokeStyle = `rgba(255, 164, 77, ${effect.life / effect.maxLife})`;
        ctx.lineWidth = 5 * (1 - progress);
        ctx.beginPath();
        ctx.arc(effect.x, effect.y, 16 + progress * effect.radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (const fieldEffect of this.empFields) {
        ctx.strokeStyle = `rgba(94, 247, 255, ${fieldEffect.life / fieldEffect.maxLife})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(fieldEffect.x, fieldEffect.y, fieldEffect.radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (const wave of this.bossShockwaves) {
        const progress = 1 - wave.life / wave.maxLife;
        ctx.strokeStyle = `${wave.color}bb`;
        ctx.lineWidth = 6 * (1 - progress);
        ctx.beginPath();
        ctx.arc(wave.x, wave.y, progress * wave.radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      this.player.render(ctx);
      if (this.meleeFlash > 0) {
        ctx.strokeStyle = `rgba(255, 231, 154, ${this.meleeFlash / 0.18})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(this.player.x, this.player.y, 36 + (0.18 - this.meleeFlash) * 260, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (this.pulseFlash > 0) {
        const progress = 1 - this.pulseFlash / 0.42;
        ctx.strokeStyle = `rgba(93, 235, 255, ${this.pulseFlash / 0.42})`;
        ctx.lineWidth = 5 * (1 - progress);
        ctx.beginPath();
        ctx.arc(this.player.x, this.player.y, progress * 230, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (const spark of this.sparks) {
        ctx.globalAlpha = spark.life / 0.36;
        ctx.strokeStyle = "#ffe4a3";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(spark.x, spark.y);
        ctx.lineTo(spark.x - spark.vx * 0.025, spark.y - spark.vy * 0.025);
        ctx.stroke();
      }
      for (const popup of this.popups) {
        ctx.globalAlpha = popup.life / popup.maxLife;
        ctx.textAlign = "center";
        ctx.font = "800 14px Segoe UI, sans-serif";
        ctx.fillStyle = popup.text.startsWith("-") ? "#ffc17a" : "#8df5e7";
        ctx.fillText(popup.text, popup.x, popup.y);
      }
      ctx.globalAlpha = 1;
      ctx.restore();
      ctx.textAlign = "left";
      ctx.font = "700 11px Segoe UI, sans-serif";
      ctx.fillStyle = "#b9d1d7";
      ctx.fillText("CAPACITOR", 24, 32);
      ctx.fillStyle = "#182b33";
      ctx.fillRect(24, 40, 170, 10);
      const energyRatio = this.player.energy / this.player.maxEnergy;
      ctx.fillStyle = energyRatio > 0.25 ? "#42e6ed" : "#ff765e";
      ctx.fillRect(24, 40, 170 * energyRatio, 10);
      ctx.strokeStyle = "#55737c";
      ctx.strokeRect(24, 40, 170, 10);
      ctx.textAlign = "left";
      ctx.fillStyle = "#b9d1d7";
      ctx.font = "700 10px Segoe UI, sans-serif";
      ctx.fillText("VITALS", 24, 66);
      ctx.fillStyle = "#281b23";
      ctx.fillRect(24, 72, 170, 9);
      const healthRatio = this.player.health / 100;
      ctx.fillStyle = healthRatio > 0.3 ? "#eb6b71" : "#ffad5c";
      ctx.fillRect(24, 72, 170 * healthRatio, 9);
      ctx.strokeStyle = "#755157";
      ctx.strokeRect(24, 72, 170, 9);
      ctx.fillStyle = "#c8d8dc";
      ctx.font = "700 10px Segoe UI, sans-serif";
      ctx.fillText(`ORBIT ${this.orbiting.length}/${this.orbitCapacity}`, 24, 99);
      ctx.textAlign = "center";
      ctx.fillStyle = "#b9d1d7";
      ctx.font = "700 12px Segoe UI, sans-serif";
      const currentLevel = this.levels[this.levelIndex];
      ctx.fillText(`${currentLevel.name.toUpperCase()}  |  WAVE ${this.waveIndex + 1}/${currentLevel.waves.length}`, WIDTH / 2, 32);
      const boss = this.enemies.find((enemy) => enemy.type === "colossus" || enemy.type === "sovereign");
      if (boss) {
        const bossX = WIDTH / 2 - 180;
        ctx.textAlign = "center";
        ctx.fillStyle = "#ffb5a0";
        ctx.font = "800 11px Segoe UI, sans-serif";
        ctx.fillText(boss.name.toUpperCase(), WIDTH / 2, 60);
        ctx.fillStyle = "#281b23";
        ctx.fillRect(bossX, 68, 360, 10);
        ctx.fillStyle = boss.type === "colossus" && boss.platesRemaining > 0 ? "#e4a962" : "#f05e71";
        ctx.fillRect(bossX, 68, 360 * (boss.hp / boss.maxHp), 10);
        ctx.strokeStyle = "#8b5355";
        ctx.strokeRect(bossX, 68, 360, 10);
        if (boss.type === "colossus") {
          ctx.fillStyle = "#e9c994";
          ctx.fillText(`ARMOR PLATES ${boss.platesRemaining}/4`, WIDTH / 2, 96);
        } else {
          ctx.fillStyle = boss.polarity === "pull" ? "#69e9ff" : "#ff799c";
          ctx.fillText(`POLARITY ${boss.polarity.toUpperCase()} - ${boss.polarityTimer.toFixed(1)}s`, WIDTH / 2, 96);
        }
      }
      if (this.state === State.PLAYING && this.waveBannerTimer > 0) {
        ctx.textAlign = "center";
        ctx.fillStyle = `rgba(94, 243, 250, ${Math.min(1, this.waveBannerTimer)})`;
        ctx.font = "900 24px Segoe UI, sans-serif";
        ctx.fillText(this.waveIndex === 0 && this.levelIndex === 0 ? "SCRAP DRONES INBOUND" : `WAVE ${this.waveIndex + 1} INBOUND`, WIDTH / 2, HEIGHT / 2 - 115);
      }
      ctx.textAlign = "right";
      ctx.fillStyle = "#d6e7ea";
      ctx.font = "700 14px Segoe UI, sans-serif";
      ctx.fillText(`SCORE ${this.score}`, WIDTH - 24, 34);
      if (this.combo > 0) {
        const multiplier = Math.min(8, 1 + Math.floor((this.combo - 1) / 2));
        ctx.fillStyle = "#ffd26e";
        ctx.font = "900 20px Segoe UI, sans-serif";
        ctx.fillText(`${this.combo} HIT  x${multiplier}`, WIDTH - 24, 62);
        ctx.fillStyle = "#382d23";
        ctx.fillRect(WIDTH - 174, 71, 150, 5);
        ctx.fillStyle = "#ffd26e";
        ctx.fillRect(WIDTH - 174, 71, 150 * (this.comboTimer / 4), 5);
      }
      if (this.state === State.MENU) {
        ctx.textAlign = "center";
        ctx.fillStyle = "#eaf7fa";
        ctx.font = "900 54px Segoe UI, sans-serif";
        ctx.fillText("MAGNET FIGHTER", WIDTH / 2, 220);
        ctx.fillStyle = "#50e4f2";
        ctx.font = "600 16px Segoe UI, sans-serif";
        ctx.fillText("CLICK TO ENTER THE ARENA", WIDTH / 2, 274);
        ctx.fillStyle = "#adbdc2";
        ctx.font = "600 13px Segoe UI, sans-serif";
        ctx.fillText("CLICK LOWER HALF OR PRESS L FOR LEVEL SELECT", WIDTH / 2, 330);
      } else if (this.state === State.LEVEL_SELECT) {
        this.renderLevelSelect(ctx);
      } else if (this.state === State.LEVEL_CLEAR) {
        ctx.fillStyle = "rgba(4, 9, 14, .82)";
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
        ctx.textAlign = "center";
        ctx.fillStyle = "#8ff9ed";
        ctx.font = "900 42px Segoe UI, sans-serif";
        ctx.fillText("LEVEL COMPLETE", WIDTH / 2, 220);
        ctx.fillStyle = "#eff8f8";
        ctx.font = "700 18px Segoe UI, sans-serif";
        ctx.fillText(`SCORE ${this.score}  |  BEST COMBO ${this.bestCombo}`, WIDTH / 2, 270);
        const accuracy = this.shotsFired ? Math.round(Math.min(1, this.successfulHits / this.shotsFired) * 100) : 0;
        ctx.font = "600 14px Segoe UI, sans-serif";
        const rank = this.bestCombo >= 12 ? "S" : this.bestCombo >= 6 ? "A" : "B";
        ctx.fillText(`ACCURACY ${accuracy}%  |  HAZARD KILLS ${this.hazardKills}  |  RANK ${rank}`, WIDTH / 2, 300);
        ctx.fillStyle = "#50e4f2";
        ctx.font = "600 14px Segoe UI, sans-serif";
        ctx.fillText("CLICK TO SELECT NEXT OPERATION", WIDTH / 2, 335);
      } else if (this.state === State.PAUSED) {
        ctx.fillStyle = "rgba(4, 9, 14, .82)";
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
        ctx.textAlign = "center";
        ctx.fillStyle = "#eaf7fa";
        ctx.font = "900 44px Segoe UI, sans-serif";
        ctx.fillText("PAUSED", WIDTH / 2, 230);
        ctx.fillStyle = "#63e6ee";
        ctx.font = "600 16px Segoe UI, sans-serif";
        ctx.fillText("PRESS ESC OR CLICK TO RESUME", WIDTH / 2, 282);
      } else if (this.state === State.GAME_OVER) {
        ctx.fillStyle = "rgba(4, 9, 14, .86)";
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
        ctx.textAlign = "center";
        ctx.fillStyle = "#ff806e";
        ctx.font = "900 46px Segoe UI, sans-serif";
        ctx.fillText("SYSTEM FAILURE", WIDTH / 2, 225);
        ctx.fillStyle = "#e5f3f5";
        ctx.font = "600 16px Segoe UI, sans-serif";
        ctx.fillText("CLICK TO RETRY OR PRESS L TO SELECT A LEVEL", WIDTH / 2, 280);
      }
      this.renderTutorial(ctx);
    }

    renderTutorial(ctx) {
      if (this.state !== State.PLAYING || this.tutorialTimer <= 0) return;
      const progress = Math.ceil(this.tutorialTimer);
      let instruction = "HOLD LEFT MOUSE TO PULL METAL";
      if (this.grappleTarget) instruction = "HEAVY ANCHOR LOCKED - PULL TO GRAPPLE";
      else if (this.orbiting.length > 0) instruction = "RELEASE LEFT MOUSE TO LAUNCH ORBITING SCRAP";
      else if (this.pullHeld) instruction = "FIELD ACTIVE - MOVE AIM TO SELECT METAL";
      ctx.fillStyle = "rgba(7, 18, 24, .92)";
      ctx.fillRect(22, HEIGHT - 100, 370, 76);
      ctx.strokeStyle = "#46dce7";
      ctx.lineWidth = 1;
      ctx.strokeRect(22, HEIGHT - 100, 370, 76);
      ctx.fillStyle = "#74eaf0";
      ctx.textAlign = "left";
      ctx.font = "800 10px Segoe UI, sans-serif";
      ctx.fillText(`FIELD TRAINING  |  ${progress}s`, 36, HEIGHT - 80);
      ctx.fillStyle = "#e9f4f4";
      ctx.font = "700 12px Segoe UI, sans-serif";
      ctx.fillText(instruction, 36, HEIGHT - 58);
      ctx.strokeStyle = "#d7f8fb";
      ctx.lineWidth = 2;
      ctx.strokeRect(342, HEIGHT - 89, 28, 42);
      ctx.beginPath();
      ctx.moveTo(356, HEIGHT - 89);
      ctx.lineTo(356, HEIGHT - 72);
      ctx.stroke();
      ctx.fillStyle = this.pullHeld ? "#44eff7" : "#51636a";
      ctx.fillRect(344, HEIGHT - 87, 11, 12);
      ctx.fillStyle = this.repelHeld ? "#ff7561" : "#51636a";
      ctx.fillRect(357, HEIGHT - 87, 11, 12);
      ctx.fillStyle = "#9bb6bc";
      ctx.font = "600 8px Segoe UI, sans-serif";
      ctx.fillText("L", 349, HEIGHT - 58);
      ctx.fillText("R", 361, HEIGHT - 58);
    }

    renderLevelSelect(ctx) {
      ctx.fillStyle = "rgba(5, 10, 15, .95)";
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      ctx.textAlign = "center";
      ctx.fillStyle = "#eaf7fa";
      ctx.font = "900 34px Segoe UI, sans-serif";
      ctx.fillText("SELECT OPERATION", WIDTH / 2, 88);
      for (let index = 0; index < this.levels.length; index += 1) {
        const column = index % 5;
        const row = Math.floor(index / 5);
        const x = 120 + column * 144;
        const y = 155 + row * 135;
        const unlocked = this.unlockedLevels.has(index);
        ctx.fillStyle = unlocked ? "#152a33" : "#10171b";
        ctx.strokeStyle = unlocked ? "#4cbcc5" : "#39454a";
        ctx.lineWidth = 2;
        ctx.fillRect(x, y, 128, 104);
        ctx.strokeRect(x, y, 128, 104);
        ctx.fillStyle = unlocked ? "#bceef0" : "#708087";
        ctx.font = "800 14px Segoe UI, sans-serif";
        ctx.fillText(`LEVEL ${index + 1}`, x + 64, y + 26);
        ctx.font = "600 10px Segoe UI, sans-serif";
        const name = this.levels[index].name;
        ctx.fillText(name.length > 19 ? `${name.slice(0, 17)}...` : name, x + 64, y + 49);
        const record = this.levelScores[index];
        ctx.fillStyle = unlocked ? "#f5c769" : "#879095";
        ctx.fillText(record ? `SCORE ${record.score}  /  x${record.combo}` : unlocked ? "READY" : "LOCKED", x + 64, y + 76);
      }
      ctx.fillStyle = "#92adb4";
      ctx.font = "600 13px Segoe UI, sans-serif";
      ctx.fillText("CLICK AN UNLOCKED OPERATION  |  ESC TO RETURN", WIDTH / 2, 460);
    }
    renderTethers(ctx) {
      const active = this.objects.concat(this.enemies).filter((object) => object.magnetized);
      if (active.length === 0) return;
      const startX = this.player.x + Math.cos(this.player.aim) * 22;
      const startY = this.player.y + Math.sin(this.player.aim) * 22;
      for (let index = 0; index < active.length; index += 1) {
        const object = active[index];
        const color = object.magneticMass === 2 ? "#ff9c5e" : "#51edfa";
        const dx = object.x - startX;
        const dy = object.y - startY;
        const distance = Math.hypot(dx, dy);
        const segments = Math.max(4, Math.floor(distance / 24));
        ctx.save();
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.7 + Math.sin(this.time * 18 + index) * 0.18;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        for (let step = 1; step < segments; step += 1) {
          const progress = step / segments;
          const wave = Math.sin(this.time * 32 + step * 2.7 + index) * 5;
          ctx.lineTo(startX + dx * progress - (dy / distance) * wave,
            startY + dy * progress + (dx / distance) * wave);
        }
        ctx.lineTo(object.x, object.y);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(object.x, object.y, object.radius + 5 + Math.sin(this.time * 12) * 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  const canvas = document.getElementById("game");
  if (!canvas) throw new Error("Missing #game canvas.");
  const game = new Game(canvas);
  requestAnimationFrame(game.frame);
})();
