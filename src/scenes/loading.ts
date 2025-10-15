import { Application, Container, Sprite, Text, Graphics } from 'pixi.js';
import { gsap } from 'gsap';

export class HelloWorld extends Container {
    app: Application;
    colorSprite: Sprite;
    graySprite: Sprite;
    maskGraphics: Graphics;
    state: { 
        velocity: { x: number; y: number };
        loadingPercent: number;
    };
    loadingText: Text;
    loadingInterval?: number;

    // Wave config
    wave = {
        amplitude: 10,     // wave height in pixels
        wavelength: 160,   // wave length in pixels
        speed: 1,          // wave speed
        time: 0            // animation time
    };

    // Current tweened percent (driven by gsap)
    currentPercent = 0;

    constructor(app: Application) {
        super();
        this.app = app;
        this.state = { 
            velocity: { x: 1, y: 1 },
            loadingPercent: 0
        };

        const texture = app.loader.resources['assets/loadingImage.png'].texture;

        // Grayscale sprite (base layer)
        this.graySprite = new Sprite(texture);
        this.graySprite.tint = 0x808080; // grayscale-ish tint
        this.addChild(this.graySprite);

        // Full color sprite (will be revealed with mask)
        this.colorSprite = new Sprite(texture);
        this.addChild(this.colorSprite);

        // Mask for color reveal
        this.maskGraphics = new Graphics();
        this.addChild(this.maskGraphics);
        this.colorSprite.mask = this.maskGraphics;

        // Center both sprites
        this.centerSprites();

        // Loading percent text
        this.loadingText = new Text('Loading: 0%', {
            fontFamily: 'Arial',
            fontSize: 36,
            fill: 0xffffff,
            align: 'center',
        });
        this.loadingText.anchor.set(0.5);
        this.loadingText.x = window.innerWidth / 2;
        this.loadingText.y = this.graySprite.y + this.graySprite.height + 50;
        this.addChild(this.loadingText);

        this.startLoading();

        // Add a ticker to advance wave animation each frame
        this.app.ticker.add((delta) => {
            this.wave.time += delta * 0.1; // controls wave animation speed
            this.updateMask(this.currentPercent);
        });

        // Handle window resizing
        window.addEventListener('resize', () => {
            this.centerSprites();
            this.loadingText.x = window.innerWidth / 2;
            this.loadingText.y = this.graySprite.y + this.graySprite.height + 50;
        });
    }

    centerSprites() {
        [this.graySprite, this.colorSprite].forEach(sprite => {
            sprite.x = window.innerWidth / 2 - sprite.width / 2;
            sprite.y = window.innerHeight / 2 - sprite.height / 2;
        });
    }

    updateMask(percent: number) {
        const h = this.colorSprite.height * (percent / 100);
        const baseY = this.colorSprite.y + this.colorSprite.height - h;

        this.maskGraphics.clear();
        this.maskGraphics.beginFill(0xffffff);

        const points: number[] = [];
        const step = 10; // how detailed the wave is (smaller = smoother)

        for (let x = 0; x <= this.colorSprite.width; x += step) {
            const waveY = Math.sin((x / this.wave.wavelength) + this.wave.time * this.wave.speed) * this.wave.amplitude;
            points.push(this.colorSprite.x + x, baseY + waveY);
        }

        // Draw polygon: start left-bottom → wave → right-bottom → close shape
        this.maskGraphics.moveTo(this.colorSprite.x, this.colorSprite.y + this.colorSprite.height);
        this.maskGraphics.lineTo(this.colorSprite.x, points[1]);
        for (let i = 0; i < points.length; i += 2) {
            this.maskGraphics.lineTo(points[i], points[i + 1]);
        }
        this.maskGraphics.lineTo(this.colorSprite.x + this.colorSprite.width, this.colorSprite.y + this.colorSprite.height);
        this.maskGraphics.lineTo(this.colorSprite.x, this.colorSprite.y + this.colorSprite.height);
        
        this.maskGraphics.endFill();
    }

    startLoading() {
        const proxy = { percent: 0 };

        const animateStep = () => {
            if (this.state.loadingPercent >= 100) {
                this.state.loadingPercent = 100;
                this.loadingText.text = 'Loading: 100%';

                gsap.to(proxy, {
                    percent: 100,
                    duration: 1.2,
                    ease: "elastic.out(1, 0.4)",
                    onUpdate: () => { 
                        this.currentPercent = proxy.percent; 
                    },
                    onComplete: () => {
                        gsap.to(this.loadingText, { alpha: 0, duration: 1 });
                    }
                });
                return; 
            }

            const increment = Math.floor(Math.random() * 15) + 5; 
            const from = this.state.loadingPercent;
            const to = Math.min(100, from + increment);
            this.state.loadingPercent = to;

            gsap.to(proxy, {
                percent: to,
                duration: 1, 
                ease: "power2.out",
                onUpdate: () => {
                    this.loadingText.text = `Loading: ${Math.round(proxy.percent)}%`;
                    this.currentPercent = proxy.percent; // update tweened percent
                },
                onComplete: () => {
                    animateStep(); 
                }
            });
        };

        animateStep();
    }
}