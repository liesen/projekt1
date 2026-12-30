/**
 * UI primitives ported from game.graphics (ProgressBar, MenuButton,
 * MessageBox, TextBox, Statusbar).
 */

export class ProgressBar {
  constructor(xPos, yPos, width, height, showPercentage = true) {
    this.xPos = xPos;
    this.yPos = yPos;
    this.width = width;
    this.height = height;
    this.showPercentage = showPercentage;
    this.borderColor = '#000000';
    this.startColor = '#000000';
    this.endColor = '#0000ff';
    this.textColor = '#000000';
    this.barMax = 1;
    this.barAmount = 0;
  }

  setBorderColor(c) {
    this.borderColor = c;
  }

  setStartColor(c) {
    this.startColor = c;
  }

  setEndColor(c) {
    this.endColor = c;
  }

  setTextColor(c) {
    this.textColor = c;
  }

  setMax(barMax) {
    this.barMax = Math.max(1, barMax);
    this.barAmount = 0;
  }

  setAmount(amount) {
    this.barAmount = Math.max(0, Math.min(this.barMax, amount));
  }

  getPercentage() {
    if (this.barMax === 0 || this.barAmount === 0) return 0;
    return Math.floor((this.barAmount / this.barMax) * 100);
  }

  paint(ctx) {
    ctx.save();

    // Double outline
    ctx.strokeStyle = this.borderColor;
    ctx.lineWidth = 1;
    ctx.strokeRect(this.xPos + 0.5, this.yPos + 0.5, this.width, this.height);
    ctx.strokeRect(
      this.xPos + 1.5,
      this.yPos + 1.5,
      this.width - 2,
      this.height - 2
    );

    // Horizontal gradient fill
    const fillWidth = Math.max(
      0,
      Math.floor((this.width - 4) * (this.barAmount / this.barMax))
    );
    const gradient = ctx.createLinearGradient(
      this.xPos + 2,
      this.yPos + 2,
      this.xPos + this.width - 3,
      this.yPos + 2
    );
    gradient.addColorStop(0, this.startColor);
    gradient.addColorStop(1, this.endColor);
    ctx.fillStyle = gradient;
    ctx.fillRect(this.xPos + 2, this.yPos + 2, fillWidth, this.height - 3);

    if (this.showPercentage) {
      ctx.fillStyle = this.textColor;
      ctx.font = '12px Arial, sans-serif';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(
        `${this.getPercentage()} %`,
        Math.floor(this.width / 2) + this.xPos - 13,
        Math.floor(this.height / 2) + this.yPos + 4
      );
    }

    ctx.restore();
  }
}

export class MenuButton {
  constructor(selectedImage, unselectedImage, id, x = 0, y = 0) {
    this.id = id;
    this.selectedImage = selectedImage;
    this.unselectedImage = unselectedImage;
    this.selected = false;
    this.x = x;
    this.y = y;
  }

  setPosition(x, y) {
    this.x = x;
    this.y = y;
  }

  setSelected(selected) {
    this.selected = selected;
  }

  isSelected() {
    return this.selected;
  }

  getID() {
    return this.id;
  }

  getWidth() {
    const img = this.selected ? this.selectedImage : this.unselectedImage;
    return img ? img.width : 0;
  }

  getHeight() {
    const img = this.selected ? this.selectedImage : this.unselectedImage;
    return img ? img.height : 0;
  }

  containsPoint(px, py) {
    return (
      px >= this.x &&
      px <= this.x + this.getWidth() &&
      py >= this.y &&
      py <= this.y + this.getHeight()
    );
  }

  paint(ctx, x = this.x, y = this.y) {
    this.setPosition(x, y);
    const img = this.selected ? this.selectedImage : this.unselectedImage;
    if (img) {
      ctx.drawImage(img, this.x, this.y);
    }
  }
}

export class MessageBox {
  constructor(x, y, width, height, color, transparency = 0.5, rounded = false) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.color = color;
    this.transparency = transparency;
    this.rounded = rounded;
  }

  setPadding(top, bottom, left, right) {
    this.x += left;
    this.y += top;
    this.width -= left + right;
    this.height -= top + bottom;
  }

  getBounds() {
    return {
      x: this.x,
      y: this.y,
      width: this.width,
      height: this.height,
    };
  }

  render(ctx) {
    ctx.save();
    ctx.globalAlpha = this.transparency;
    ctx.fillStyle = this.color;

    if (this.rounded) {
      const edges = Math.trunc((this.width - this.x) / 20);
      const radius = Math.max(0, edges / 2);
      ctx.beginPath();
      ctx.roundRect(this.x, this.y, this.width, this.height, radius);
      ctx.fill();
    } else {
      ctx.fillRect(this.x, this.y, this.width, this.height);
    }

    ctx.restore();
  }
}

export class TextBox {
  constructor(x, y, width, height, text, color = '#ffffff', font = 'bold 14px Arial, sans-serif') {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.text = text;
    this.color = color;
    this.font = font;
  }

  setPadding(top, bottom, left, right) {
    this.x += left;
    this.y += top;
    this.width -= left + right;
    this.height -= top + bottom;
  }

  render(ctx) {
    ctx.save();
    ctx.fillStyle = this.color;
    ctx.font = this.font;
    ctx.textBaseline = 'alphabetic';

    // Approximate Java TextLayout line spacing: ascent * 1.5
    const fontMatch = /(\d+)px/.exec(this.font);
    const fontSize = fontMatch ? parseInt(fontMatch[1], 10) : 14;
    const lineHeight = fontSize * 1.26;

    const paragraphs = this.text.split('\n');
    let posY = this.y;

    for (const para of paragraphs) {
      const words = para.trim().split(/\s+/);
      let line = '';

      for (const word of words) {
        const candidate = line ? `${line} ${word}` : word;
        if (ctx.measureText(candidate).width > this.width && line) {
          ctx.fillText(line, this.x, posY);
          posY += lineHeight;
          line = word;
        } else {
          line = candidate;
        }
      }
      if (line) {
        ctx.fillText(line, this.x, posY);
        posY += lineHeight;
      }
    }

    ctx.restore();
  }
}

export class Statusbar {
  constructor(size, engine) {
    this.size = size;
    this.engine = engine;
    this.font = '11px Arial, sans-serif';
  }

  render(ctx) {
    const players = this.engine.getPlayers();
    if (!players.length) return;

    ctx.save();
    ctx.font = this.font;
    ctx.textBaseline = 'alphabetic';

    const boxLength = Math.trunc(this.size.width / players.length);
    const boxHeight = 14;

    for (let i = 0; i < players.length; i++) {
      const p = players[i];
      ctx.fillStyle = p.getColor();
      ctx.fillText(
        `${p.getName()}: ${p.getScore()} (${p.getShip().getEnergy()})`,
        5 + i * boxLength,
        boxHeight
      );
    }

    ctx.restore();
  }
}
