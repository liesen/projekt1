import { dataPreLoader } from './dataPreLoader.js';
import {
  MenuButton,
  MessageBox,
  ProgressBar,
  Statusbar,
  TextBox,
} from './ui.js';

/**
 * Base screen with optional background image.
 * Ported from game.graphics.screens.Screen.
 */
class Screen {
  constructor(size) {
    this.size = size;
    this.backgroundImage = null;
  }

  setBackground(img) {
    this.backgroundImage = img;
  }

  render(ctx) {
    if (this.backgroundImage) {
      ctx.drawImage(
        this.backgroundImage,
        0,
        0,
        this.size.width,
        this.size.height
      );
    } else {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, this.size.width, this.size.height);
    }
  }
}

/**
 * Loading splash screen.
 * Ported from game.graphics.screens.SplashScreenCanvas.
 */
export class SplashScreen extends Screen {
  constructor(size) {
    super(size);
    this.progressMessage = 'Initiating AudioPlayer';
    this.progressBar = new ProgressBar(
      Math.trunc(size.width / 2 - 400 / 2),
      400,
      400,
      20,
      true
    );
    this.progressBar.setBorderColor('#333333');
    this.progressBar.setStartColor('#ffffff');
    this.progressBar.setEndColor('#999999');
  }

  setMessage(text) {
    this.progressMessage = text;
  }

  setProgress(loaded, total) {
    if (this.progressBar.barMax !== total && total > 0) {
      this.progressBar.setMax(total);
    }
    this.progressBar.setAmount(loaded);
  }

  render(ctx) {
    const bg = dataPreLoader.getImage('splash_background');
    if (bg) {
      this.setBackground(bg);
    }
    super.render(ctx);

    ctx.save();
    ctx.fillStyle = '#ff0000';
    ctx.font = '14px monospace';
    ctx.textBaseline = 'alphabetic';
    const textWidth = ctx.measureText(this.progressMessage).width;
    const textX = Math.trunc(this.size.width / 2 - textWidth / 2);
    ctx.fillText(this.progressMessage, textX, 390);
    ctx.restore();

    this.progressBar.paint(ctx);
  }
}

/**
 * Main menu screen with 4 selectable image buttons.
 * Ported from game.graphics.screens.MenuScreen.
 */
export class MenuScreen extends Screen {
  constructor(size) {
    super(size);
    this.setBackground(dataPreLoader.getImage('menu_background'));

    this.buttons = [
      new MenuButton(
        dataPreLoader.getImage('menu_play_on'),
        dataPreLoader.getImage('menu_play_off'),
        0
      ),
      new MenuButton(
        dataPreLoader.getImage('menu_instructions_on'),
        dataPreLoader.getImage('menu_instructions_off'),
        1
      ),
      new MenuButton(
        dataPreLoader.getImage('menu_credits_on'),
        dataPreLoader.getImage('menu_credits_off'),
        2
      ),
      new MenuButton(
        dataPreLoader.getImage('menu_exit_on'),
        dataPreLoader.getImage('menu_exit_off'),
        3
      ),
    ];

    this.selected = 0;
    this.buttons[0].setSelected(true);
    this.layoutButtons();
  }

  layoutButtons() {
    const x = 77;
    let y = 264;
    for (const btn of this.buttons) {
      btn.setPosition(x, y);
      y += btn.getHeight();
    }
  }

  selectNext() {
    this.buttons[this.selected].setSelected(false);
    this.selected = (this.selected + 1) % this.buttons.length;
    this.buttons[this.selected].setSelected(true);
  }

  selectPrevious() {
    this.buttons[this.selected].setSelected(false);
    this.selected =
      (this.selected - 1 + this.buttons.length) % this.buttons.length;
    this.buttons[this.selected].setSelected(true);
  }

  selectByIndex(index) {
    if (index < 0 || index >= this.buttons.length || index === this.selected) {
      return false;
    }
    this.buttons[this.selected].setSelected(false);
    this.selected = index;
    this.buttons[this.selected].setSelected(true);
    return true;
  }

  getSelectedButtonID() {
    return this.buttons[this.selected].getID();
  }

  hitTestButton(x, y) {
    for (let i = 0; i < this.buttons.length; i++) {
      if (this.buttons[i].containsPoint(x, y)) {
        return i;
      }
    }
    return -1;
  }

  render(ctx) {
    super.render(ctx);
    const x = 77;
    let y = 264;
    for (const btn of this.buttons) {
      btn.paint(ctx, x, y);
      y += btn.getHeight();
    }
  }
}

/**
 * Active gameplay screen.
 * Ported from game.graphics.screens.PlayScreen.
 */
export class PlayScreen extends Screen {
  constructor(size, engine) {
    super(size);
    this.engine = engine;
    this.statusbar = new Statusbar(size, engine);
    this.setBackground(dataPreLoader.getImage('play_background'));
  }

  render(ctx) {
    super.render(ctx);
    this.statusbar.render(ctx);
    this.engine.render(ctx);

    if (this.engine.paused) {
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.fillRect(0, 0, this.size.width, this.size.height);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 28px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', this.size.width / 2, this.size.height / 2 - 8);

      ctx.font = '14px Arial, sans-serif';
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(
        'Press P to resume  •  Press ESC for main menu',
        this.size.width / 2,
        this.size.height / 2 + 22
      );
      ctx.restore();
    }
  }
}

/**
 * Instructions screen.
 * Ported from game.graphics.screens.InstructionScreen.
 */
export class InstructionScreen extends Screen {
  constructor(size) {
    super(size);
    this.setBackground(dataPreLoader.getImage('menu_background'));

    this.messageBox = new MessageBox(
      0,
      0,
      size.width,
      size.height,
      'rgb(25, 25, 25)',
      0.5,
      true
    );
    this.messageBox.setPadding(140, 60, 40, 40);

    const mb = this.messageBox.getBounds();

    this.goBackTextBox = new TextBox(
      size.width - 250,
      size.height - 30,
      size.width,
      size.height,
      'Press ESC to return to main menu',
      '#ffffff',
      'italic 13px Arial, sans-serif'
    );

    const bodyFont = 'bold 15px Arial, sans-serif';

    this.winningTextBox = new TextBox(
      mb.x,
      mb.y,
      mb.width,
      mb.height,
      'A player will strive to makes as many transports as possible. The game ends when a player has made completed a certain amount of assignments or has made a certain amount of credits. The game also ends if a player travels out of bounds and does not have sufficient credits to re-enter the game.',
      '#ffffff',
      bodyFont
    );
    this.winningTextBox.setPadding(25, 10, 10, 10);

    this.controllingTextBox = new TextBox(
      mb.x,
      mb.y,
      mb.width,
      mb.height,
      'Player one uses the keyboard arrows.\n Player number two uses W (up), S (down), A (left) and D (right).',
      '#ffffff',
      bodyFont
    );
    this.controllingTextBox.setPadding(132, 10, 10, 10);

    this.scoringTextBox = new TextBox(
      mb.x,
      mb.y,
      mb.width,
      mb.height,
      "Rewards for completing an assignment (transporting a passenger from its start to it's destination) are given in form of simple points, one for each assignment, but also in form of space money. The credits are used by the player to buy energy for his/her ship. Energy is fuel and without fuel, the ship won't fly.",
      '#ffffff',
      bodyFont
    );
    this.scoringTextBox.setPadding(188, 10, 10, 10);
  }

  render(ctx) {
    super.render(ctx);
    this.messageBox.render(ctx);
    this.goBackTextBox.render(ctx);
    this.winningTextBox.render(ctx);
    this.controllingTextBox.render(ctx);
    this.scoringTextBox.render(ctx);
  }
}

/**
 * Credits screen.
 * Ported from game.graphics.screens.CreditsScreen.
 */
export class CreditsScreen extends Screen {
  constructor(size) {
    super(size);
    this.setBackground(dataPreLoader.getImage('menu_background'));

    this.messageBox = new MessageBox(
      0,
      0,
      size.width,
      size.height,
      'rgb(25, 25, 25)',
      0.5,
      true
    );
    this.messageBox.setPadding(140, 60, 40, 40);

    const mb = this.messageBox.getBounds();

    this.goBackTextBox = new TextBox(
      size.width - 250,
      size.height - 30,
      size.width,
      size.height,
      'Press ESC to return to main menu',
      '#ffffff',
      'italic 13px Arial, sans-serif'
    );

    const bodyFont = 'bold 14px Arial, sans-serif';

    this.textBox = new TextBox(
      mb.x,
      mb.y,
      mb.width,
      mb.height,
      'Developed by Johan Liesén, Karl Olofsson and Jimmy Stridh in Project IT1 at Information Engineering, Chalmers Univerity of Technology, 2004.',
      '#ffffff',
      bodyFont
    );
    this.textBox.setPadding(25, 10, 10, 10);

    this.greetingsBox = new TextBox(
      mb.x,
      mb.y,
      mb.width,
      mb.height,
      'Greetings goes out to Lena Ph for helping us in the hard, cold and windy moments. OH IT HURTS',
      '#ffffff',
      bodyFont
    );
    this.greetingsBox.setPadding(80, 10, 10, 10);
  }

  render(ctx) {
    super.render(ctx);
    this.messageBox.render(ctx);
    this.goBackTextBox.render(ctx);
    this.textBox.render(ctx);
    this.greetingsBox.render(ctx);
  }
}

/**
 * Browser-friendly exit screen (replaces System.exit(0)).
 */
export class ExitScreen extends Screen {
  constructor(size) {
    super(size);
    this.setBackground(dataPreLoader.getImage('splash_background'));

    this.messageBox = new MessageBox(
      0,
      0,
      size.width,
      size.height,
      'rgb(15, 15, 20)',
      0.65,
      true
    );
    this.messageBox.setPadding(175, 175, 90, 90);
  }

  render(ctx) {
    super.render(ctx);
    this.messageBox.render(ctx);

    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      'Thanks for playing Interstellar Taxi!',
      this.size.width / 2,
      235
    );

    ctx.font = '14px Arial, sans-serif';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(
      'Press ENTER, ESC, or click anywhere to return to the main menu.',
      this.size.width / 2,
      270
    );
    ctx.restore();
  }
}
