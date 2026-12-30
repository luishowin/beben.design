// Run against a local docs server. See README for Playwright setup.
// Fixtures execute inside each game's closure in a test-only response.
// The site contains no debug commands and test scores stay in a fresh profile.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';

const { chromium } = createRequire(import.meta.url)('playwright-core');
const home = 'http://127.0.0.1:' + (process.env.PORT || 4186) + '/games/';
const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/google-chrome',
    args: ['--disable-dev-shm-usage']
});

const checks = {
    chess() {
        function perft(depth, color) {
            const list = allMoves(color);
            if (depth === 1) return list.length;
            return list.reduce((sum, mv) => sum + trial(mv, () => perft(depth - 1, color === 'w' ? 'b' : 'w')), 0);
        }
        check(perft(4, 'w') === 197281, 'opening move tree');
        const move = (x, y, a, b) => {
            const to = movesFor(x, y).find(m => m.x === a && m.y === b);
            check(to, 'legal move');
            applyMove({ from: {x,y}, to });
        };
        move(5,6,5,5); move(4,1,4,3); move(6,6,6,4); move(3,0,7,4);
        check(inCheck('w') && !allMoves('w').length, 'checkmate');
        reset();
        move(4,6,4,4); move(0,1,0,2); move(4,4,4,3); move(3,1,3,3); move(4,3,3,2);
        check(!board[3][3] && board[2][3].c === 'w', 'en passant');
        reset();
        board[7][5] = board[7][6] = null;
        move(4,7,6,7);
        check(board[7][5].t === 'R' && !board[7][7], 'castle');
        reset();
        board[7][5] = board[7][6] = board[6][5] = null;
        board[5][5] = {t:'R', c:'b'};
        check(!movesFor(4,7).some(m => m.castle), 'no castling through check');
        board.forEach(row => row.fill(null));
        board[0][2] = {t:'B', c:'b'};
        board[7][5] = {t:'B', c:'w'};
        check(insufficientMaterial(), 'same-colour bishops');
        board[1][2] = {t:'B', c:'w'};
        check(!insufficientMaterial(), 'opposite-colour bishops');
        reset();
    },
    checkers() {
        reset('2p');
        board.forEach(row => row.fill(0));
        board[5][0] = board[5][4] = 1;
        board[4][1] = board[2][3] = board[0][1] = -1;
        const forced = aiStaticMoves(board, 1);
        check(forced.length === 1 && forced[0].jump, 'compulsory capture');
        playerMove(forced[0].from, forced[0].to);
        check(chain && turn === 1 && moves.length === 1, 'continue with the same piece');
        playerMove(sel, moves[0]);
        check(turn === -1 && caps.red === 2, 'complete multi-jump');
        reset('cpu');
    },
    'four-in-a-row'() {
        newBoard();
        cells[5] = [1,1,1,0,2,2,2];
        check(bestMove(2) === 3, 'immediate win');
        check(wins(cells, 5, 0, 1) === null, 'three is not four');
        newBoard();
    },
    'five-letter'() {
        for (let i = 0; i < PUZZLES.length; i++) {
            load(i,true);
            check(answer.length===81 && entries.length===PUZZLES[i].clues.length, 'grid or clue count');
            const words = entries.map(e => e.cells.map(n => answer[n]).join(''));
            check(new Set(words).size===entries.length, 'duplicate answer');
            check(entries.every(e => e.cells.length>=3 && e.clue), 'short entry or missing clue');
            squares.forEach((cell,n) => check([0,1].every(dir =>
                entries.some(e => e.dir===dir && e.cells.includes(n))), 'unchecked square'));
            const seen = new Set(entries[0].cells);
            for (const _ of entries) for (const e of entries) {
                if (e.cells.some(n=>seen.has(n))) e.cells.forEach(n=>seen.add(n));
            }
            check(seen.size===squares.filter(Boolean).length, 'disconnected puzzle');
        }
        load(0,true);
        onKey('H'); onKey('A'); onKey('S');
        check(active===1 && cursor===5, 'advance after first word');
        selectCell(0,1);
        check(entries[active].dir===1 && letters[cursor]==='H', 'crossing');
        onKey('X'); onKey('BACK');
        check(!letters[0], 'erase at crossing');
        onKey('Z'); checkGrid();
        check(errors.has(0), 'incorrect letter');
        document.querySelector('#hint').click();
        check(correct(0) && !errors.has(0), 'hint fixes selected letter');
        load(1); load(0);
        check(letters[0]==='H', 'saved puzzle');
        load(0,true);
    },
    sudoku() {
        const puzzle = makePuzzle(solvedGrid(), CLUES.hard);
        check(countSolutions(puzzle.slice(), 2) === 1, 'unique puzzle');
    },
    solitaire() {
        reset(false);
        const deck = ['stock', ...Object.keys(piles)].flatMap(k => cards[k]);
        check(deck.length === 52 && new Set(deck).size === 52 && cards.stock.length === 24, 'deal');
        cards.waste = [0]; cards.c0 = [14]; cards.c1 = [1]; cards.c2 = [];
        const src = {key:'waste', index:0};
        check(legal(src, 'f0') && !legal(src, 'f1'), 'foundation suit');
        check(legal(src, 'c0') && !legal(src, 'c1') && !legal(src, 'c2'), 'tableau colour and rank');
        cards.waste = [12];
        check(legal(src, 'c2'), 'king to empty pile');
        reset(true);
        check(cards.stock.length === 52, 'sprint deal');
        reset(false);
    },
    '2048'() {
        grid = Array.from({length:4}, () => Array(4).fill(null));
        grid[0] = [2,2,2,2].map((val,c) => ({ r:0, c, val, el:document.createElement('div') }));
        move('left');
        check(grid[0][0].val === 4 && grid[0][1].val === 4 && !grid[0][2], 'single merge per tile');
        reset();
        check(!busy && !finishMove && !pending, 'reset cancels animation');
    },
    snake() {
        chooseSpeed('normal');
        pushDir(DIRS.left);
        check(!queue.length && !started, 'reversal rejected');
        pushDir(DIRS.up); pushDir(DIRS.left); tick(); tick();
        check(snake[0].x === 9 && snake[0].y === 9, 'buffered turns');
        reset();
    },
    'maze-muncher'() {
        for (let i = 0; i < 30; i++) {
            reset();
            check(open(ghost.cx,ghost.cy) && open(1,R-3) && open(2,R-2), 'valid spawns');
            pushDir(DIRS.up);
            for (let j = 0; j < 32; j++) update(1/240);
            pushDir(DIRS.down);
            for (let j = 0; j < 32; j++) update(1/240);
            check(player.cy === R-2, 'reverse corridor');
        }
        reset();
    },
    'star-swarm'() {
        started = true;
        aliens.splice(1);
        pBullets = [{x:2,y:99},{x:alienX(aliens[0])+4,y:alienY(aliens[0])+10}];
        update(1/240);
        check(wave === 2 && !pBullets.length && aliveCount() === COLS * ROWS, 'last hit resets wave');
        reset();
    },
    blockfall() {
        board[ALL-1].fill('red');
        board[ALL-2].fill('red');
        clearRows = [ALL-2, ALL-1];
        finishLock();
        check(lines === 2 && score === 100 && !board.flat().some(Boolean), 'double clear');
        reset();
    },
    'dune-surf'() {
        const tick = count => { for (let i=0;i<count;i++) update(1/240); };
        press(); tick(17); release(); tick(250);
        check(grounded && !bonus && coins >= 3, 'tap jumps without rotation and collects coins');
        check(Math.abs(rideY+4-groundAt(rideX)) < 0.01, 'board follows terrain');
        reset();
        for (const h of heights.slice(1,-1)) {
            const left = (surface(h.x)-surface(h.x-0.01))/0.01;
            const right = (surface(h.x+0.01)-surface(h.x))/0.01;
            check(Math.abs(left-right)<0.001,'continuous terrain tangent');
        }
        for (const speed of [204,280,404]) {
            reset();
            const gap=gaps[0];
            rideX=gap.a-24; rideY=surface(rideX)-4; runSpeed=speed;
            press(); tick(15); release(); tick(290);
            check(!over && grounded && rideX>gap.b, 'cross first gap at '+speed);
        }
        reset();
        rideX=gaps[0].a-1; rideY=surface(rideX)-4; started=true;
        tick(12); press(); tick(12); release(); tick(290);
        check(!over && grounded, 'late jump at lip');
        reset();
        heights.forEach(h => h.h = rideY + 4);
        press();
        for (let i=0; i<222; i++) update(1/240);
        release();
        for (let i=0; i<110; i++) update(1/240);
        check(!over && grounded && bonus === 100, 'landed flip');
        reset();
    },
    'safari-hop'() {
        function tick(n) { for(let i=0;i<n;i++) update(1/240); }
        check(player.y >= camY && player.y + player.h <= camY + view.h, 'visible spawn');
        player.x = 52 * TILE;
        started = true;
        update(1/240);
        hurt('test');
        check(checkpoint === 51 && player.x === 51 * TILE && lives === 2, 'checkpoint');
        reset();
        control('key','right');
        tick(8);
        check(player.vx>0 && player.vx<MOVE,'gradual acceleration');
        control('key',null);
        tick(10);
        check(player.vx===0,'braking');
        control('space','jump');
        control('space',null);
        tick(65);
        const tapHeight=BASE-player.y-player.h;
        reset();
        control('space','jump');
        tick(108);
        check(tapHeight>40 && BASE-player.y-player.h>tapHeight*2,'variable jump height');
        control('space',null);
        tick(80);
        control('space','jump');
        tick(25);
        check(player.vy<0,'pre-landing jump buffer');
        reset();
        player.x=22*TILE-3;
        player.vx=MOVE;
        control('run','right');
        tick(15);
        check(!player.grounded && player.vy>0,'left the bank');
        control('space','jump');
        tick(1);
        check(player.vy<0,'late jump at river edge');
        reset();
        player.x=12*TILE+4;
        control('space','jump');
        tick(30);
        check(tileAt(12,8)==='U' && player.vy>0,'bonus block hit from below');
        reset();
        started=true;
        player.x=pickups[0].x-12;
        tick(1);
        check(timers.shield===6,'shield collected');
        player.x=walkers[0].x;
        tick(1);
        check(lives===3 && walkers[0].alive && player.shieldPulse>0,'shield protects on contact');
        player.x=23*TILE;
        tick(80);
        check(lives===2,'shield cannot skip a river');
        reset();
        started=true;
        player.x=pickups[1].x-12;
        tick(1);
        check(timers.spear===5,'spear collected');
        player.x=walkers[1].x-87;
        tick(1);
        check(!walkers[1].alive && score===100,'spear clears nearby lion');
        player.x=pickups[2].x-12;
        tick(1);
        const before=score;
        award(50,0,0);
        check(score===before+100 && timers.double===6,'stacked double points');
        tick(1441);
        check(!timers.double && !timers.spear,'power expiry');
        const expiredScore=score;  // A patrolling lion can enter spear range while we wait.
        award(50,0,0);
        check(score===expiredScore+50,'normal points restored');
        reset();
        // Run the actual route with input alone, stopping just before the flag
        // so the completion overlay does not interfere with the pause tests.
        const jumps=[21,34.3,45,58.5,69,82.3,93,109.3,118,127.4,143,159.1];
        control('run','right');
        for(let i=0;i<6000 && player.x<169*TILE && lives===3;i++) {
            if(player.grounded && player.x+12>=jumps[0]*TILE) {
                jumps.shift();
                control('hop','jump');
            }
            if(player.vy>0 && active('jump')) control('hop',null);
            tick(1);
        }
        check(player.x>=169*TILE && lives===3 && checkpoint===150,'full course');
        check(pickups.every(item=>item.taken),'all pickups reachable');
        reset();
    },
    'brick-bash'() {
        launch();
        check(!stuck && ball.vy < 0 && Math.abs(ball.vx) > 0, 'angled serve');
        ball.x = paddle.x;
        ball.y = paddleY() - paddle.h / 2 - ball.r;
        ball.vy = ball.speed;
        step(1/240);
        check(ball.vy < 0 && Math.abs(ball.vx) > 0, 'centre hit cannot bounce straight up forever');
        ball.y = view.h + ball.r * 2;
        step(1/240);
        check(stuck && lives === 2, 'loss resets serve');
        reset();
    },
    wingbeat() {
        flap();
        const m = metrics();
        gates[0].x = bird.x - m.gateW - bird.r;
        update(1/240); update(1/240);
        check(score === 1 && gates[0].gap === m.gap, 'one point per gate and stable gap');
        for (let i = 0; i < 50; i++) {
            const prev = gates.at(-1);
            spawnGate(m, prev.x + m.spacing);
            const gate = gates.at(-1);
            check(gate.cy > gate.gap / 2 && gate.cy + gate.gap / 2 < m.ground, 'accessible gap');
            check(Math.abs(prev.cy - gate.cy) <= view.h * 0.2, 'limited change of height');
        }
        reset();
    },
    skystack() {
        const side = current.side;
        t = Math.PI / (2 * current.speed);
        drop();
        check(score === 1 && streak === 1 && stack[1].w === baseW(), 'perfect placement');
        check(current.side === -side, 'alternate sides');
        drop();
        check(score === 2 && !streak && stack[2].w < baseW(), 'partial overlap');
        reset();
    },
    'paddle-duel'() {
        chooseMode('2p');
        update(1);
        check(phase === 'serve', 'wait for opening serve');
        keys = {a:true, ArrowRight:true};
        keyboardPaddle(0.1);
        check(pPaddle.x > view.w / 2 && cPaddle.x < view.w / 2, 'independent controls');
        serve();
        const vy = ball.vy;
        bouncePaddle(ball.x + 12);
        check(ball.vy * vy < 0 && rally === 1, 'return serve');
        keys = {};
        showSelect();
    },
    'pixel-dash'() {
        jump(); jump();
        update(1/240);
        check(!onGround() && runner.vy < 0, 'jump from ground');
        duck(true);
        check(runner.vy > 0 && runner.duck, 'fast descent');
        jump();
        for (let i = 0; i < 5; i++) update(1/240);
        check(runner.vy < 0 && !jumpBuffer, 'buffered landing jump');

        const step = 1/240, bird = () => obstacles.find(o => o.kind === 'vult');
        const quiet = () => { reset(); running = true; distToNext = Infinity; };
        // Landing on a bird knocks it down and bounces the runner.
        quiet(); addBird(1);
        obstacles[0].x = runner.x - obstacles[0].w / 2;
        runner.y = obstacles[0].y - 2; runner.vy = 200;
        for (let i = 0; i < 12 && bird(); i++) update(step);
        check(!dead && !bird() && fallen.length === 1 && runner.vy < 0, 'landing on a bird');
        check(total() === Math.floor(score) + 10, 'bird points');
        // Running into one, or hitting it from below, still ends the run.
        for (const [y, vy] of [[0, 0], [6, -300]]) {
            quiet(); addBird(1);
            obstacles[0].x = runner.x;
            runner.y = groundY() - y; runner.vy = vy;
            update(step);
            check(dead, 'bird hit from the front or below');
            document.querySelector('.arc-overlay .arc-action--primary').click();   // Replay
        }
        // A swarm is announced over clear ground, then passes a ducking runner,
        // at the starting speed and at the top speed.
        for (const fast of [false, true]) for (let round = 0; round < 6; round++) {
            quiet();
            if (fast) speed = 560 * (view.w / 500);
            swarm.count = round;
            spawnObstacle(); distToNext = Infinity;      // the last rock before the alert
            obstacles[0].kind = 'rock';
            const rock = obstacles[0];
            swarm.timer = step;
            update(step);
            check(swarm.phase === 'warn', 'swarm alert');
            const seen = new Set();
            let sharedGround = false, steps = 0;
            while (swarm.phase !== 'wait' && steps++ < 240 * 20) {
                if (obstacles.includes(rock)) runner.y = groundY() - 90 * unit();   // clear of the rock
                else { runner.y = groundY(); runner.vy = 0; duck(true); }
                update(step);
                obstacles.forEach(o => { if (o.pace > 1) seen.add(o); });
                sharedGround ||= seen.size > 0 && obstacles.some(o => o.kind !== 'vult' && o.x + o.w > runner.x - runner.w);
            }
            check(!dead && swarm.phase === 'wait' && !bird(), 'swarm passes a ducking runner');
            check(seen.size === Math.min(5 + round, 9), 'swarm size');
            check(!sharedGround, 'no rock ahead once the swarm arrives');
        }
        document.querySelectorAll('.arc-toast').forEach(el => el.classList.remove('arc-toast--show'));
        reset();
    },
    'void-dodger'() {
        function tick(n) { for(let i=0;i<n;i++) update(1/240); }
        const r = canvas.getBoundingClientRect();
        steer({isPrimary:true, clientX:r.left - 30});
        check(target === 29, 'left wing inside the field');
        steer({isPrimary:true, clientX:r.right + 30});
        check(target === view.w - 29, 'right wing inside the field');
        started=true;
        tick(1);
        check(ship.x>view.w/2 && ship.x<view.w/2+1,'steer without teleporting');
        tick(120);
        check(ship.x===target && ship.vx===0,'brake at target');
        hit();
        hit();
        check(lives === LIVES - 1 && invuln > 0, 'collision protection');
        reset();
        started=true;
        roids=[];
        items=['shield','double','slow'].map(kind=>({kind,x:ship.x,y:shipY()}));
        asteroid(ship.x,shipY(),18,0,160,1);
        asteroid(ship.x+37,shipY(),18,0,160,2);
        tick(1);
        check(lives===LIVES && roids.length===1 && timers.shield===6,'shield on contact');
        tick(119);
        check(roids[0].y-shipY()<37 && timers.slow>4,'time dilation');
        tick(15);
        check(score>35 && score<36,'doubled near miss');
        tick(24);
        check(score<37,'one reward per asteroid');
        run.tick(6);
        check(Object.values(timers).every(v=>v===0),'expire all bonuses');
        reset();
    },
    'hop-across'() {
        cars = [];
        hop(-1,0); update(0.04); hop(-1,0); update(0.13);
        check(frog.lane === LANES - 2, 'buffer next hop');
        frog.hopT = 0; frog.lane = 0;
        hop(-1,0);
        check(score === 100 && frog.lane === LANES && speedMul > 1, 'crossing');
        reset();
    },
    'wave-rider'() {
        function tick(n) { for(let i=0;i<n;i++) update(1/240); }
        started = true;
        islets.push({x:px+35, y:py, r:20, ramp:true, ph:0});
        corals.push({x:px, y:py, r:12, ph:0});
        update(1/240);
        check(lives === LIVES && airT > 0 && score >= 25, 'ramp protects during takeoff');
        islets = []; airT = 0;
        update(1/240);
        check(lives === LIVES - 1, 'grounded collision');
        reset();
        started=true;
        tick(290);
        check(airT>0 && jumpHeight()>0 && lives===LIVES,'opening ramp reachable');
        tick(230);
        check(!airT && landing>0 && lives===LIVES,'land clear of island');
        reset();
        started=true;
        items=['shield','double','magnet'].map(kind=>({kind,x:px,y:py}));
        stars=[{x:px+105,y:py+30}];
        corals=[{x:px,y:py,ph:1,r:15}];
        tick(1);
        check(lives===LIVES && timers.shield===6 && timers.magnet===7,'protected from coral');
        tick(40);
        check(!stars.length && score>100 && score<102,'magnet and doubled star');
        hearts=[{x:px,y:py}];
        tick(1);
        check(lives===LIVES+1,'heart pickup');
        for(let i=0;i<60;i++) {
            islets=[]; corals=[]; buoys=[]; items=[]; stars=[];
            speed=300; powerT=0;
            spawnSection();
            const obstacles=[...islets,...corals,...buoys];
            check(items.length===1 && obstacles.length<=3 && obstacles.every(a=>
                Math.abs(a.y-items[0].y)>70),'unobstructed bonus lane');
        }
        reset();
    },
    'pocket-putt'() {
        check(new Set(order).size === 5, 'five distinct holes');
        for (const course of HOLES) {
            hole = course;
            prepareCourse();
            check(hole.lane.every(([x,y]) => !inWater(x,y)), course.name + ' dry route');
            check(!inSand(...hole.start) && !inSand(...hole.hole), course.name + ' clear tee and cup');
            check(hole.traps.every(trap => trap.every(([x,y]) => !inWater(x,y))), course.name + ' bunker overlaps water');
        }
        reset();
    }
};

try {
    const ctx = await browser.newContext({ hasTouch: true, viewport: {width:390, height:844}, serviceWorkers:'block' });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    page.setDefaultTimeout(5000);
    await page.goto(home);
    const links = await page.locator('.game-card').evaluateAll(cards => cards.map(c => c.href));
    assert.equal(new Set(links).size, 22);
    for (const link of links) {
        const slug = link.split('/').at(-2);
        assert.ok(checks[slug], 'Missing rules test for ' + slug);
        const original = readFileSync(new URL('../docs/games/' + slug + '/index.html', import.meta.url), 'utf8');
        const test = 'function check(ok, msg) { if (!ok) throw Error(msg); }\n' +
            'const test = { ' + checks[slug].toString() + ' }; test[Object.keys(test)[0]](); window.tested = true;\n';
        const at = original.lastIndexOf('})();');
        assert.ok(at > 0, slug + ' missing game scope');
        await page.route(link, route => route.fulfill({
            contentType:'text/html', body:original.slice(0, at) + test + original.slice(at)
        }));
        await page.goto(link);
        assert.deepEqual(errors, [], slug + ' ' + errors.join(', '));
        assert.equal(await page.evaluate(() => window.tested), true, slug);
        const picker = page.locator('.arc-panel button').first();
        if (await picker.count()) await picker.tap();
        await page.locator('.arc-overlay').waitFor({state:'detached'});
        assert.equal(await page.locator('main').evaluate(el => el.inert), false, slug);
        await page.locator('.arc-pause-btn').tap();
        await page.locator('.arc-pause button').last().tap();
        await page.keyboard.press('Escape');
        await page.locator('.arc-pause button').first().tap();
        await page.locator('.arc-overlay').waitFor({state:'detached'});
        assert.deepEqual(errors, [], slug);
    }
    // A cancelled or interrupted drag must not count as a stroke.
    await page.goto(home + 'pocket-putt/');
    const cdp = await ctx.newCDPSession(page);
    const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    const rect = await page.locator('canvas').boundingBox();
    const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2;
    for (const action of ['cancel', 'interrupt', 'shoot']) {
        await touch('touchStart', {x,y});
        await touch('touchMove', {x, y:y+50});
        if (action === 'interrupt') await page.keyboard.press('Escape');
        await touch(action === 'cancel' ? 'touchCancel' : 'touchEnd');
        assert.equal(await page.locator('.arc-score-slot').textContent(), action === 'shoot' ? 'H1 1' : 'H1 0');
        if (action === 'interrupt') await page.locator('.arc-pause button').first().tap();
    }
    await ctx.close();
    console.log('Passed game rules and pause/settings checks for the 22-game catalogue.');

    // Use the unmodified pages to check real playfield bounds after rotation.
    const layout = await browser.newContext({hasTouch:true, serviceWorkers:'block'});
    const screen = await layout.newPage();
    screen.on('pageerror', err => errors.push(err.message));
    for (const link of links) {
        await screen.goto(link);
        const picker = screen.locator('.arc-panel button').first();
        if (await picker.count()) await picker.tap();
        await screen.locator('.arc-overlay').waitFor({state:'detached'});
        for (const [width, height] of [[390,844], [740,360], [320,568], [820,1180], [1024,768], [1366,768]]) {
            await screen.setViewportSize({width,height});
            const outside = await screen.evaluate(async () => {
                await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
                const stage = document.querySelector('.arc-stage').getBoundingClientRect();
                const selectors = 'canvas, .board, .cw, .sol, .sh-touch--on, .arc-status, .pad, .pad-ctrl, .bf-hud, .wl-keys, .sol-controls, #duck';
                return [...document.querySelectorAll(selectors)].filter(el => {
                    const b = el.getBoundingClientRect();
                    return b.width && (b.left < stage.left - 1 || b.right > stage.right + 1 ||
                        b.top < stage.top - 1 || b.bottom > stage.bottom + 1);
                }).map(el => el.id || el.className);
            });
            assert.deepEqual(outside, [], link + ' at ' + width + 'x' + height + ' ' + outside.join(', '));
        }
    }
    assert.deepEqual(errors, []);
    await layout.close();
    console.log('Passed layout checks at six screen sizes.');

    const offline = await browser.newContext();
    const installed = await offline.newPage();
    installed.on('pageerror', err => errors.push(err.message));
    await installed.goto(home);
    await installed.waitForFunction(() => navigator.serviceWorker.controller, null, {timeout:15000});
    const version = await installed.locator('.hub-tagline span').last().textContent();
    assert.deepEqual(await installed.evaluate(() => caches.keys()), ['beben-arcade-' + version]);
    await offline.setOffline(true);
    // A stale icon still decodes and reports the correct dimensions.
    // Compare the bytes actually served by the offline worker with the build.
    const icons = await installed.locator('.game-icon img').evaluateAll(images =>
        Promise.all(images.map(async image => {
            const response = await fetch(image.src);
            const digest = await crypto.subtle.digest('SHA-256', await response.arrayBuffer());
            return [image.getAttribute('src'), Array.from(new Uint8Array(digest))];
        })));
    assert.equal(icons.length, links.length);
    for (const [src, hash] of icons) {
        const file = readFileSync(new URL('../docs/games/' + src, import.meta.url));
        assert.deepEqual(Buffer.from(hash), createHash('sha256').update(file).digest(), src);
    }
    for (const link of links) {
        await installed.goto(link);
        assert.equal(await installed.locator('body').getAttribute('data-game'), link.split('/').at(-2));
        assert.ok(await installed.locator('.arc-mark').evaluate(img => img.naturalWidth > 0));
    }
    assert.deepEqual(errors, []);
    console.log('Passed offline launch checks for all games.');
} finally {
    await browser.close();
}
