/* Shared controls, vector drawing and timed bonuses for the two endless runs.
   The game owns the clock. Effects stop when its fixed-step loop is paused. */
function ArcadeRun(view, special) {
    'use strict';
    const g=view.ctx, W=view.w, H=view.h;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
    const hash=n=>{ const x=Math.sin(n*12.9898+6.23)*43758; return x-Math.floor(x); };
    const paths=new Map();
    // Only static local contours belong in the cache.
    function path(d,color,stroke,width=1) {
        if (!paths.has(d)) paths.set(d,new Path2D(d));
        const p=paths.get(d);
        if (color) { g.fillStyle=color; g.fill(p); }
        if (stroke) { g.strokeStyle=stroke; g.lineWidth=width; g.stroke(p); }
    }
    function oval(x,y,w,h,color,angle=0) {
        g.beginPath(); g.ellipse(x,y,w,h,angle,0,2*Math.PI);
        g.fillStyle=color; g.fill();
    }
    function line(color,width,...pts) {
        g.strokeStyle=color; g.lineWidth=width; g.beginPath();
        g.moveTo(pts[0],pts[1]);
        for(let i=2;i<pts.length;i+=2) g.lineTo(pts[i],pts[i+1]);
        g.stroke();
    }
    function box(x,y,w,h,color,r=0) {
        g.fillStyle=color;
        if (!r) return g.fillRect(x,y,w,h);
        g.beginPath(); g.roundRect(x,y,w,h,r); g.fill();
    }
    function gradient(x,y,endX,endY,...colors) {
        const fill=g.createLinearGradient(x,y,endX,endY);
        colors.forEach((color,i)=>fill.addColorStop(i/(colors.length-1),color));
        return fill;
    }
    function glow(x,y,r,color,alpha=1) {
        const fill=g.createRadialGradient(x,y,0,x,y,r);
        fill.addColorStop(0,color); fill.addColorStop(1,color+'00');
        g.save(); g.globalAlpha*=alpha;
        box(x-r,y-r,2*r,2*r,fill); g.restore();
    }
    function label(str,x,y,size,color,outline) {
        g.textAlign='center'; g.textBaseline='middle';
        g.font='800 '+size+'px system-ui, sans-serif';
        if(outline) { g.lineWidth=3; g.strokeStyle=outline; g.strokeText(str,x,y); }
        g.fillStyle=color; g.fillText(str,x,y);
    }
    const powers={
        shield:{color:'#53edf9',name:'Shield',seconds:6},
        double:{color:'#ffdb45',name:'2× points',seconds:6},
        [special]:special==='slow'?{color:'#c6a0ff',name:'Slow time',seconds:5}
                                :{color:'#ff91c3',name:'Magnet',seconds:7}
    };
    const timers={}, particles=[], notices=[];
    let pulse=0;
    function reset() {
        for(const kind in powers) timers[kind]=0;
        particles.length=notices.length=pulse=0;
    }
    function tick(dt) {
        for(const kind in timers) timers[kind]=Math.max(0,timers[kind]-dt);
        pulse=Math.max(0,pulse-dt*4);
        for(let i=particles.length-1;i>=0;i--) {
            const p=particles[i];
            p.x+=dt*p.vx; p.y+=dt*p.vy; p.life-=dt;
            if(p.life<=0) particles.splice(i,1);
        }
        for(let i=notices.length-1;i>=0;i--) if((notices[i].age+=dt)>0.78) notices.splice(i,1);
    }
    function burst(x,y,color,count=12) {
        if(reduced.matches) return;
        for(let i=0;i<count;i++) {
            const a=i*2.4, v=40+Math.random()*115;
            particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,color,life:0.16+Math.random()*0.27});
        }
    }
    function pop(x,y,text,color='#ffec8a') {
        notices.push({x:clamp(x,46,W-46),y:Math.max(y-30,98),text,color,age:0});
    }
    function collect(kind,x,y) {
        const p=powers[kind];
        timers[kind]=p.seconds;
        burst(x,y,p.color,19);
        pop(x,y,p.name,p.color);
        Arcade.audio.play('coinup'); Arcade.haptics.buzz('success');
    }
    function block(x,y) {
        if(timers.shield<=0) return false;
        pulse=1;
        burst(x,y,powers.shield.color);
        Arcade.audio.play('bounce');
        return true;
    }
    function bubble(x,y,r) {
        if(!timers.shield) return;
        g.save(); g.translate(x,y);
        const radius=r+pulse*6;
        oval(0,0,radius,radius,'#34eaff22');
        g.strokeStyle='#03648b'; g.lineWidth=4; g.stroke();
        g.strokeStyle='#7dffff'; g.lineWidth=2+pulse*3; g.stroke();
        g.beginPath(); g.arc(0,0,radius-4,3.5,4.4);
        g.strokeStyle='white'; g.lineWidth=2; g.stroke();
        g.restore();
    }
    function badge(kind,x,y,size=1) {
        const color=powers[kind].color;
        g.save(); g.translate(x,y); g.scale(size,size);
        if(size>=1) glow(0,0,34,color,0.66);
        oval(0,0,19,19,'#102240');
        oval(0,0,17.5,17.5,color);
        oval(0,0,15,15,gradient(0,-15,0,15,'#37426b','#06132e'));
        if(kind==='shield') {
            path('M0 -11 L10 -7 Q11 5 0 11 Q-11 5 -10 -7Z','#11afdf','#eeffff',1.6);
            path('M0 -9 L8 -6 Q9 4 0 9Z',color);
            line('white',1.8,-6,-5,-2,-7);
        } else if(kind==='slow') {
            path('M-7 -9 Q-7 -3 0 0 Q7 -3 7 -9Z M-7 9 Q-7 3 0 0 Q7 3 7 9Z',color,'#f7eaff',1.6);
            for(const a of [-9,9]) line('#fff',2.6,-8,a,8,a);
        } else if(kind==='magnet') {
            g.rotate(0.5);
            path('M-7 -8 V0 A7 7 0 0 0 7 0 V-8',null,color,5.5);
            for(const a of [-7,7]) line('#fff',5.5,a,-8,a,-6);
        } else label('2×',0,-0.5,16,color);
        if(size>=1) path('M12 -22 L14 -16 20 -14 14 -12 12 -6 10 -12 4 -14 10 -16Z','#fff');
        g.restore();
    }
    function hud(lives,progress) {
        g.save();
        for(const p of particles) {
            g.globalAlpha=clamp(p.life*5,0,1);
            line(p.color,2,p.x,p.y,p.x-p.vx*0.043,p.y-p.vy*0.043);
        }
        for(const n of notices) {
            g.globalAlpha=clamp((0.78-n.age)*5,0,1);
            label(n.text,n.x,n.y-n.age*36,16,n.color,'#0a1837');
        }
        g.globalAlpha=1;
        const ink='#061527db';
        box(12,12,22*lives+14,32,ink,16);
        for(let i=0;i<lives;i++) {
            g.save(); g.translate(30+i*22,28);
            path('M0 9 C-18 -4 -6 -13 0 -6 C6 -13 18 -4 0 9Z','#ff4867','#ffdbc5',1.5);
            oval(-4,-4,2,1.2,'white',-0.55); g.restore();
        }
        box(W-108,12,96,32,ink,16);
        label(progress,W-60,27,16,'#effbff');
        let x=12;
        for(const [kind,time] of Object.entries(timers)) {
            if(!time) continue;
            const p=powers[kind];
            box(x,50,126,34,ink,17);
            badge(kind,x+17,67,0.73);
            label(p.name,x+65,64,13,'white');
            label(Math.ceil(time)+'s',x+108,64,13,p.color);
            box(x+36,74,75,3,'#465773',1.5);
            box(x+36,74,75*time/p.seconds,3,p.color,1.5);
            x+=133;
        }
        g.restore();
    }
    function prompt(y,headline,hint) {
        const x=W/2;
        box(x-151,y-31,302,62,'#07172cef',20);
        label(headline,x,y-10,18,'white');
        label(hint,x,y+13,14,'#a4eaff');
    }

    // Keep a pointer target and key intent mutually exclusive. The shared
    // arcade shell already captures one primary pointer for each surface.
    function controls({vertical=false,aim,clear,start,canPlay}) {
        const keys=new Set(), canvas=view.canvas;
        const left=['ArrowLeft','KeyA'], right=['ArrowRight','KeyD'];
        const up=['ArrowUp','KeyW'], down=['ArrowDown','KeyS'];
        const bindings=vertical?[...left,...right,...up,...down]:[...left,...right];
        const pressed=bindings=>Number(bindings.some(code=>keys.has(code)));
        let pointer=null;
        function cancel() { pointer=null; keys.clear(); clear(); }
        function point(e) {
            if(!e.isPrimary || !canPlay()) return;
            e.preventDefault();
            keys.clear(); start(); aim(e);
        }
        canvas.addEventListener('pointerdown',e=>{
            if(!e.isPrimary || !canPlay()) return;
            pointer=e.pointerId; point(e);
        });
        canvas.addEventListener('pointermove',e=>{
            if(pointer===e.pointerId || (!vertical && e.pointerType==='mouse')) point(e);
        });
        canvas.addEventListener('pointerup',e=>{ if(pointer===e.pointerId) pointer=null; });
        for(const type of ['pointercancel','lostpointercapture']) canvas.addEventListener(type,e=>{
            if(pointer===e.pointerId) cancel();
        });
        document.addEventListener('keydown',e=>{
            if(!bindings.includes(e.code) || !canPlay()) return;
            e.preventDefault();
            if(e.repeat) return;
            pointer=null; clear(); start(); keys.add(e.code);
        });
        document.addEventListener('keyup',e=>keys.delete(e.code));
        return {cancel, x:()=>pressed(right)-pressed(left), y:()=>pressed(down)-pressed(up)};
    }
    return {clamp,hash,reduced,path,oval,line,box,gradient,glow,label,controls,
        timers,reset,tick,burst,pop,collect,block,bubble,badge,hud,prompt};
}
