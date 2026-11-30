"use strict";
const API_URL = "/tasks";
async function chargerTaches() {
  try {
    const reponse = await fetch(API_URL);
    const taches = await reponse.json();
    return taches.filter((t) => !t.done);
  } catch (err) {
    return [];
  }
}

 
class MenuScene extends Phaser.Scene {
  constructor() {
    super("menu");
  }
 
  create() {
    const { width, height } = this.scale;
    this.add.text(width / 2, height / 2 - 30, "Task Catcher", {
      fontSize: "40px", color: "#F97316", fontStyle: "bold",
    }).setOrigin(0.5);
    this.add.text(width / 2, height / 2 + 30, "Espace ou clic pour jouer", {
      fontSize: "18px", color: "#FFFFFF",
    }).setOrigin(0.5);
    this.input.keyboard.once("keydown-SPACE", () => this.scene.start("jeu"));
    this.input.once("pointerdown", () => this.scene.start("jeu"));

  }
}

class JeuScene extends Phaser.Scene {
  constructor() {
    super("jeu");
  }
 
  create() {
    this.score = 0;
    this.vies = 3;
    this.taches = [{ id: null, title: "Tâche" }];
    this.texte = this.add.text(16, 16, "", { fontSize: "18px", color: "#FFFFFF" });
    this.majTexte();

    chargerTaches().then((taches) => {
    if (taches.length > 0) this.taches = taches;
    });

 
    // Le panier : un rectangle avec un corps physique
    this.panier = this.add.rectangle(400, 420, 120, 20, 0xf97316);
    this.physics.add.existing(this.panier);
    this.panier.body.setCollideWorldBounds(true);
 
    // Clavier et souris
    this.touches = this.input.keyboard.createCursorKeys();
    this.input.on("pointermove", (pointeur) => {
      this.panier.x = Phaser.Math.Clamp(pointeur.x, 60, this.scale.width - 60);
    });
    this.cartes = this.physics.add.group();
    this.physics.add.overlap(this.panier, this.cartes, this.attraper, null, this);
    this.time.addEvent({
    delay: 1200, loop: true,
    callback: this.lancerCarte, callbackScope: this,
    });

  }

  

  lancerCarte() {
  const tache = Phaser.Utils.Array.GetRandom(this.taches);
  const x = Phaser.Math.Between(20, this.scale.width - 180);
  const carte = this.add.text(x, -30, tache.title, {
    fontSize: "16px", color: "#18181B", backgroundColor: "#FFF7ED",
    padding: { x: 10, y: 6 },
  });
  carte.setData("tache", tache);
  this.cartes.add(carte);
  carte.body.setVelocityY(120 + this.score * 10);
}

 
  update() {
    const vitesse = 450;
    if (this.touches.left.isDown) this.panier.body.setVelocityX(-vitesse);
    else if (this.touches.right.isDown) this.panier.body.setVelocityX(vitesse);
    else this.panier.body.setVelocityX(0);
    for (const carte of [...this.cartes.getChildren()]) {
    if (carte.y > this.scale.height) this.rater(carte);
    }

  }
  attraper(panier, carte) {
  carte.body.enable = false; // ne compte qu'une fois
  const tache = carte.getData("tache");
    if (tache.id !== null) {
    fetch(`${API_URL}/${tache.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: tache.title, done: true }),
    });
    this.taches = this.taches.filter((t) => t.id !== tache.id);
    if (this.taches.length === 0) this.taches = [{ id: null, title: "Tâche" }];
    }

  this.score += 1;
  this.majTexte();
  this.tweens.add({
  targets: carte, scale: 1.4, alpha: 0, duration: 250,
  onComplete: () => carte.destroy(),
});
this.tweens.add({ targets: this.panier, scaleX: 1.15, duration: 80, yoyo: true });

}
 
rater(carte) {
  carte.destroy();
  this.vies -= 1;
  this.majTexte();
  this.cameras.main.shake(150, 0.01);
  if (this.vies === 0) this.scene.start("fin", { score: this.score });
}
 
majTexte() {
  this.texte.setText(`Score : ${this.score}   Vies : ${this.vies}`);
}

}
class FinScene extends Phaser.Scene {
  constructor() {
    super("fin");
  }
 
  init(donnees) {
    this.score = donnees.score;
  }
 
  create() {
    const { width, height } = this.scale;
    this.add.text(width / 2, height / 2 - 30, "Partie terminée", {
      fontSize: "36px", color: "#F97316", fontStyle: "bold",
    }).setOrigin(0.5);
    this.add.text(width / 2, height / 2 + 20, `Score : ${this.score}`, {
      fontSize: "22px", color: "#FFFFFF",
    }).setOrigin(0.5);
    this.add.text(width / 2, height / 2 + 60, "Espace pour rejouer", {
      fontSize: "16px", color: "#CBD5E1",
    }).setOrigin(0.5);
    this.input.keyboard.once("keydown-SPACE", () => this.scene.start("jeu"));
  }
}

 
// Toujours en fin de fichier, après les classes
const config = {
  type: Phaser.AUTO,
  width: 800,
  height: 450,
  parent: "jeu",
  backgroundColor: "#18181B",
  physics: { default: "arcade", arcade: { debug: false } },
  scene: [MenuScene, JeuScene, FinScene],
};
 
new Phaser.Game(config);
