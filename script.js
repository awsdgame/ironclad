// script.js
    const cvs = document.getElementById('game');
    const ctx = cvs.getContext('2d');
    const W = cvs.width, H = cvs.height;

    const player = { x: 120, y: H/2, vx:0, vy:0, r:16, hull:100, ammo:60, fireCD:0 };
    let score = 0;

    const bullets = [];
    const enemies = [];
    const scraps = [];
    const puffs = []; // smoke/explosion particles

    const keys = new Set();
    addEventListener('keydown', e=>{ if(['w','a','s','d','W','A','S','D',' '].includes(e.key)) e.preventDefault(); keys.add(e.key); });
    addEventListener('keyup', e=> keys.delete(e.key));

    function spawnEnemy(){
      const y = 50 + Math.random()*(H-100);
      const sp = 1.5 + Math.random()*1.8;
      const zig = Math.random()<0.5;
      enemies.push({ x: W+30, y, r:15, vx: -sp, vy: zig? (Math.random()<0.5? -0.8:0.8):0, t:0, hp:2 });
    }
    setInterval(spawnEnemy, 1400);

    function fire(){
      if(player.fireCD>0 || player.ammo<=0) return;
      bullets.push({ x: player.x+20, y: player.y-4, vx: 6, vy: 0, life:0 });
      bullets.push({ x: player.x+20, y: player.y+4, vx: 6, vy: 0, life:0 });
      player.fireCD = 8; player.ammo -= 2;
    }

    function update(){
      // Controls
      const up = keys.has('w')||keys.has('W');
      const dn = keys.has('s')||keys.has('S');
      const lt = keys.has('a')||keys.has('A');
      const rt = keys.has('d')||keys.has('D');
      if(keys.has(' ')||keys.has('Space')) fire();

      const acc = 0.4, drag = 0.9;
      if(up) player.vy -= acc; if(dn) player.vy += acc; if(lt) player.vx -= acc; if(rt) player.vx += acc;
      player.vx *= drag; player.vy *= drag;
      player.x += player.vx; player.y += player.vy;
      player.x = Math.max(20, Math.min(W-40, player.x));
      player.y = Math.max(30, Math.min(H-30, player.y));
      if(player.fireCD>0) player.fireCD--;

      // gentle engine smoke
      if(Math.random()<0.4){ puffs.push({x:player.x-18, y:player.y+3, vx:-1.2+Math.random()*0.5, vy:-0.2+Math.random()*0.4, life:40}); }

      // Bullets
      for(let i=bullets.length-1;i>=0;i--){
        const b=bullets[i]; b.x += b.vx; b.y += b.vy; b.life++;
        if(b.x>W+20) bullets.splice(i,1);
      }

      // Enemies
      for(let i=enemies.length-1;i>=0;i--){
        const e=enemies[i]; e.x += e.vx; e.t++; e.y += Math.sin(e.t*0.08)*0.8 + e.vy;
        if(e.x < -30){ enemies.splice(i,1); continue; }
        // enemy bullets (simple chance)
        if(Math.random()<0.01){ bullets.push({ x:e.x-18, y:e.y, vx:-4, vy:0, life:0, enemy:true }); }
      }

      // Scrap drift
      for(let i=scraps.length-1;i>=0;i--){ const s=scraps[i]; s.x += s.vx; s.y += s.vy; s.vy *= 0.99; if(s.x<-20) scraps.splice(i,1); }

      // Particles
      for(let i=puffs.length-1;i>=0;i--){ const p=puffs[i]; p.x+=p.vx; p.y+=p.vy; p.life--; if(p.life<=0) puffs.splice(i,1); }

      // Collisions: player with enemy/bullets
      for(let i=enemies.length-1;i>=0;i--){ const e=enemies[i]; if(dist(player,e)<player.r+e.r){ damage(20); explode(e.x,e.y); enemies.splice(i,1); dropScrap(e.x,e.y); } }
      for(let i=bullets.length-1;i>=0;i--){ const b=bullets[i]; if(!b.enemy) continue; if(dist(player,b)<player.r+6){ bullets.splice(i,1); damage(10); } }

      // Collisions: our bullets vs enemies
      for(let i=enemies.length-1;i>=0;i--){ const e=enemies[i]; for(let j=bullets.length-1;j>=0;j--){ const b=bullets[j]; if(b.enemy) continue; if(dist({x:b.x,y:b.y},{x:e.x,y:e.y})<e.r+4){ bullets.splice(j,1); e.hp--; if(e.hp<=0){ explode(e.x,e.y); enemies.splice(i,1); score+=15; dropScrap(e.x,e.y); } break; } } }

      // Collect scrap
      for(let i=scraps.length-1;i>=0;i--){ const s=scraps[i]; if(dist(player,s)<player.r+10){ scraps.splice(i,1); player.hull = Math.min(100, player.hull+15); player.ammo = Math.min(120, player.ammo+12); } }

      draw();
      if(player.hull<=0) return gameOver();
      requestAnimationFrame(update);
    }

    function damage(d){ player.hull -= d; for(let k=0;k<8;k++){ puffs.push({x:player.x, y:player.y, vx:-1+Math.random()*2, vy:-1+Math.random()*2, life:30}); } }
    function dist(a,b){ return Math.hypot(a.x-b.x, a.y-b.y); }
    function explode(x,y){ for(let k=0;k<18;k++){ puffs.push({x, y, vx:-2+Math.random()*4, vy:-2+Math.random()*4, life:30+Math.random()*20}); } }
    function dropScrap(x,y){ if(Math.random()<0.8){ scraps.push({x,y, vx:-1.5, vy:(Math.random()-.5)*0.6}); } }

    function draw(){
      ctx.clearRect(0,0,W,H);
      // parallax clouds/gears
      ctx.fillStyle = '#151414'; ctx.fillRect(0,0,W,H);
      for(let i=0;i<3;i++){
        ctx.globalAlpha = 0.08 + i*0.06;
        ctx.fillStyle = '#e9e2cf';
        const y = 80 + i*120;
        for(let x=0;x<W+100;x+=80){
          const off = (Date.now()*0.02) % 80;
          ctx.beginPath(); ctx.arc((x-off)%(W+120), y, 24+i*6, 0, Math.PI*2); ctx.fill();
        }
      }
      ctx.globalAlpha=1;

      // player ship (brass hull)
      ctx.fillStyle = '#b08b4e'; ctx.beginPath(); ctx.ellipse(player.x, player.y, 28, 14, 0, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#8a6a3c'; ctx.fillRect(player.x-22, player.y-6, 14, 12); // cockpit
      ctx.fillStyle = '#d9c7a6'; ctx.fillRect(player.x-20, player.y-4, 10, 8);
      // engine glow
      ctx.globalAlpha=.7; ctx.fillStyle='#ffcc66'; ctx.beginPath(); ctx.arc(player.x-30, player.y+3, 6, 0, Math.PI*2); ctx.fill(); ctx.globalAlpha=1;

      // enemies (iron drones)
      enemies.forEach(e=>{ ctx.fillStyle='#6b6a66'; ctx.beginPath(); ctx.ellipse(e.x, e.y, 18, 12, 0, 0, Math.PI*2); ctx.fill(); ctx.fillStyle='#c7c3b8'; ctx.fillRect(e.x-8, e.y-4, 6, 8); });

      // bullets
      bullets.forEach(b=>{ ctx.fillStyle = b.enemy ? '#ee8' : '#ffd27a'; ctx.fillRect(b.x-4, b.y-2, 8, 4); });

      // scrap
      scraps.forEach(s=>{ ctx.fillStyle = '#d0b789'; ctx.fillRect(s.x-4, s.y-4, 8, 8); ctx.strokeStyle='#7b6542'; ctx.strokeRect(s.x-4, s.y-4, 8, 8); });

      // particles
      puffs.forEach(p=>{ ctx.globalAlpha = Math.max(0, p.life/40); ctx.fillStyle = '#c9bfb0'; ctx.fillRect(p.x, p.y, 2, 2); ctx.globalAlpha=1; });

      // UI
      document.getElementById('ui').textContent = `Score: ${score} | Hull: ${Math.max(0,player.hull)} | Ammo: ${player.ammo}`;
    }

    function gameOver(){ alert(`Your airship fell from the sky! Final score: ${score}`); location.reload(); }

    update();
