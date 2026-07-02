class InteractiveAvatar {
    constructor(canvasId, imageSrc) {
        this.canvas = document.getElementById(canvasId);
        if (!this.canvas) return;
        this.ctx = this.canvas.getContext('2d');
        
        // Load Avatar Image
        this.image = new Image();
        this.image.src = imageSrc;
        this.imageLoaded = false;
        this.image.onload = () => {
            this.imageLoaded = true;
        };

        // Interaction States
        this.mouse = { x: 0, y: 0, targetX: 0, targetY: 0, isHovering: false };
        this.avatarPos = { x: 0, y: 0, floatY: 0 };
        this.maxShift = 20; // Maximum parallax shift in pixels
        this.lerpFactor = 0.08; // Smoothing factor
        
        // Particle System
        this.particles = [];
        
        // Initialize
        this.resize();
        window.addEventListener('resize', () => this.resize());
        this.setupListeners();
        
        // Start Loop
        requestAnimationFrame((t) => this.tick(t));
    }

    resize() {
        const rect = this.canvas.parentElement.getBoundingClientRect();
        this.canvas.width = rect.width * window.devicePixelRatio;
        this.canvas.height = rect.height * window.devicePixelRatio;
        this.ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
        this.width = rect.width;
        this.height = rect.height;
    }

    setupListeners() {
        // Track mouse position on the canvas
        this.canvas.addEventListener('mousemove', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            const centerX = rect.left + rect.width / 2;
            const centerY = rect.top + rect.height / 2;
            
            // Normalize mouse vector from center (-1 to 1)
            const normX = (e.clientX - centerX) / (rect.width / 2);
            const normY = (e.clientY - centerY) / (rect.height / 2);
            
            // Set target shifts
            this.mouse.targetX = normX * this.maxShift;
            this.mouse.targetY = normY * this.maxShift;
            this.mouse.isHovering = true;

            // Spawn hover particles
            if (Math.random() < 0.15) {
                const canvasMouseX = e.clientX - rect.left;
                const canvasMouseY = e.clientY - rect.top;
                this.spawnParticle(canvasMouseX, canvasMouseY);
            }
        });

        // Reset tracking on mouse leave
        this.canvas.addEventListener('mouseleave', () => {
            this.mouse.targetX = 0;
            this.mouse.targetY = 0;
            this.mouse.isHovering = false;
        });

        // Click interaction: Spawn burst of particles
        this.canvas.addEventListener('click', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            const clickX = e.clientX - rect.left;
            const clickY = e.clientY - rect.top;
            
            for (let i = 0; i < 15; i++) {
                this.spawnParticle(clickX, clickY, true);
            }
        });
    }

    spawnParticle(x, y, isBurst = false) {
        const angle = Math.random() * Math.PI * 2;
        const speed = isBurst ? (Math.random() * 3 + 2) : (Math.random() * 1 + 0.5);
        this.particles.push({
            x: x,
            y: y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - (isBurst ? 0.5 : 1), // Drift upwards
            size: Math.random() * 3 + 1,
            color: Math.random() > 0.5 ? '#7c5cbf' : '#3dc9a0',
            alpha: 1,
            life: Math.random() * 30 + (isBurst ? 20 : 15)
        });
    }

    updateParticles() {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.life--;
            p.alpha = p.life / 40;
            
            if (p.life <= 0) {
                this.particles.splice(i, 1);
            }
        }
    }

    drawParticles() {
        this.particles.forEach(p => {
            this.ctx.save();
            this.ctx.globalAlpha = p.alpha;
            this.ctx.fillStyle = p.color;
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.restore();
        });
    }

    drawBackgroundDetails(timestamp) {
        // Draw modern background geometric accents
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.02)';
        this.ctx.lineWidth = 1;
        
        // Large orbital ring
        this.ctx.beginPath();
        this.ctx.arc(this.width / 2, this.height / 2, 140, 0, Math.PI * 2);
        this.ctx.stroke();

        // Animated dashed outer accent ring
        this.ctx.strokeStyle = 'rgba(124, 92, 191, 0.08)';
        this.ctx.lineWidth = 1.5;
        this.ctx.setLineDash([8, 16]);
        this.ctx.beginPath();
        this.ctx.arc(this.width / 2, this.height / 2, 160, timestamp * 0.0002, timestamp * 0.0002 + Math.PI * 2);
        this.ctx.stroke();
        this.ctx.setLineDash([]); // Reset
    }

    tick(timestamp) {
        // Clear canvas
        this.ctx.clearRect(0, 0, this.width, this.height);

        // Update physics
        this.avatarPos.floatY = Math.sin(timestamp * 0.002) * 7;
        
        // Smooth target shifting (LERP)
        this.avatarPos.x += (this.mouse.targetX - this.avatarPos.x) * this.lerpFactor;
        this.avatarPos.y += (this.mouse.targetY - this.avatarPos.y) * this.lerpFactor;

        // Draw background layout elements
        this.drawBackgroundDetails(timestamp);

        // Update and draw particles behind avatar
        this.updateParticles();
        this.drawParticles();

        // Draw Avatar
        if (this.imageLoaded) {
            this.ctx.save();
            
            // Apply floating + mouse translation
            const drawX = this.width / 2 + this.avatarPos.x;
            const drawY = this.height / 2 + this.avatarPos.y + this.avatarPos.floatY;
            
            // Calculate scale to maintain proportions
            const size = Math.min(this.width * 0.75, 280);
            
            // Add subtle shadow glow when hovering
            if (this.mouse.isHovering) {
                this.ctx.shadowColor = 'rgba(124, 92, 191, 0.2)';
                this.ctx.shadowBlur = 20;
            }
            
            // Draw image centered
            this.ctx.drawImage(
                this.image, 
                drawX - size / 2, 
                drawY - size / 2, 
                size, 
                size
            );
            
            this.ctx.restore();
        } else {
            // Loading placeholder while image loads
            this.ctx.fillStyle = '#71717a';
            this.ctx.font = '14px Outfit';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('Loading avatar...', this.width / 2, this.height / 2);
        }

        // Loop
        requestAnimationFrame((t) => this.tick(t));
    }
}

// Instantiate once page loads
document.addEventListener('DOMContentLoaded', () => {
    new InteractiveAvatar('avatarCanvas', 'assets/images/profile.jpg');
});
