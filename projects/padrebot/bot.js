(function () {
    'use strict';

    var STORAGE_KEY = 'padre_wallet_hud_v22';
    var SOL_MINT = 'So11111111111111111111111111111111111111112';

    function getTodayKey() {
        var d = new Date();
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }

    function loadState() {
        try {
            var raw = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
            return {
                dailyDate: raw.dailyDate || getTodayKey(),
                dailyStartSol: typeof raw.dailyStartSol === 'number' ? raw.dailyStartSol : null,
                manualOverrideSol: typeof raw.manualOverrideSol === 'number' ? raw.manualOverrideSol : null,
                history: Array.isArray(raw.history) ? raw.history : [],
                playedTierToday: typeof raw.playedTierToday === 'number' ? raw.playedTierToday : 0
            };
        } catch (e) {
            return { dailyDate: getTodayKey(), dailyStartSol: null, manualOverrideSol: null, history: [], playedTierToday: 0 };
        }
    }

    function saveState() {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
    }

    var state = loadState();
    var liveSolBalance = null;
    var liveSolPrice = 180;

    // =========================================================================
    // 1. PROFIT MILESTONE SOUND EFFECTS (PARTY $10+, LION $20+, HEAVENLY $30+)
    // =========================================================================
    function getAudioContext() {
        var AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        return new AudioCtx();
    }

    // $10 - $19: Party Celebration Horn & Confetti Fanfare
    function playPartyCelebrationSound() {
        try {
            var ctx = getAudioContext();
            if (!ctx) return;
            var now = ctx.currentTime;

            var horn = ctx.createOscillator();
            var hornGain = ctx.createGain();
            horn.type = 'sawtooth';
            horn.frequency.setValueAtTime(340, now);
            horn.frequency.exponentialRampToValueAtTime(523.25, now + 0.16);
            horn.frequency.setValueAtTime(523.25, now + 0.32);

            var filter = ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(1800, now);

            hornGain.gain.setValueAtTime(0.14, now);
            hornGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

            horn.connect(filter);
            filter.connect(hornGain);
            hornGain.connect(ctx.destination);
            horn.start(now);
            horn.stop(now + 0.42);

            var notes = [1046.5, 1318.5, 1567.98, 2093.0];
            for (var i = 0; i < notes.length; i++) {
                var osc = ctx.createOscillator();
                var g = ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(notes[i], now + 0.18 + i * 0.07);
                g.gain.setValueAtTime(0.1, now + 0.18 + i * 0.07);
                g.gain.exponentialRampToValueAtTime(0.001, now + 0.18 + i * 0.07 + 0.25);
                osc.connect(g);
                g.connect(ctx.destination);
                osc.start(now + 0.18 + i * 0.07);
                osc.stop(now + 0.18 + i * 0.07 + 0.25);
            }
        } catch (e) {}
    }

    // $20 - $29: Deep Lion Roar Sound Effect
    function playLionRoarSound() {
        try {
            var ctx = getAudioContext();
            if (!ctx) return;
            var now = ctx.currentTime;

            var growl1 = ctx.createOscillator();
            var growl2 = ctx.createOscillator();
            var growlFilter = ctx.createBiquadFilter();
            var growlGain = ctx.createGain();

            growl1.type = 'sawtooth';
            growl2.type = 'triangle';

            growl1.frequency.setValueAtTime(110, now);
            growl1.frequency.linearRampToValueAtTime(148, now + 0.22);
            growl1.frequency.exponentialRampToValueAtTime(58, now + 1.15);

            growl2.frequency.setValueAtTime(55, now);
            growl2.frequency.linearRampToValueAtTime(74, now + 0.22);
            growl2.frequency.exponentialRampToValueAtTime(32, now + 1.15);

            growlFilter.type = 'lowpass';
            growlFilter.frequency.setValueAtTime(420, now);
            growlFilter.frequency.linearRampToValueAtTime(680, now + 0.25);
            growlFilter.frequency.exponentialRampToValueAtTime(180, now + 1.15);

            growlGain.gain.setValueAtTime(0.01, now);
            growlGain.gain.linearRampToValueAtTime(0.28, now + 0.18);
            growlGain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);

            growl1.connect(growlFilter);
            growl2.connect(growlFilter);
            growlFilter.connect(growlGain);
            growlGain.connect(ctx.destination);

            growl1.start(now);
            growl2.start(now);
            growl1.stop(now + 1.2);
            growl2.stop(now + 1.2);

            var bufferSize = ctx.sampleRate * 1.1;
            var noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
            var output = noiseBuffer.getChannelData(0);
            for (var i = 0; i < bufferSize; i++) {
                output[i] = Math.random() * 2 - 1;
            }
            var whiteNoise = ctx.createBufferSource();
            whiteNoise.buffer = noiseBuffer;

            var noiseFilter = ctx.createBiquadFilter();
            noiseFilter.type = 'bandpass';
            noiseFilter.frequency.setValueAtTime(260, now);
            noiseFilter.Q.setValueAtTime(1.8, now);

            var noiseGain = ctx.createGain();
            noiseGain.gain.setValueAtTime(0.01, now);
            noiseGain.gain.linearRampToValueAtTime(0.16, now + 0.2);
            noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 1.1);

            whiteNoise.connect(noiseFilter);
            noiseFilter.connect(noiseGain);
            noiseGain.connect(ctx.destination);
            whiteNoise.start(now);
            whiteNoise.stop(now + 1.1);
        } catch (e) {}
    }

    // $30+: Heavenly, Satisfying Short Tune
    function playHeavenlyTuneSound() {
        try {
            var ctx = getAudioContext();
            if (!ctx) return;
            var now = ctx.currentTime;

            var chordNotes = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98];
            for (var i = 0; i < chordNotes.length; i++) {
                var startT = now + i * 0.085;
                var osc = ctx.createOscillator();
                var shimmer = ctx.createOscillator();
                var gain = ctx.createGain();

                osc.type = 'sine';
                shimmer.type = 'triangle';
                osc.frequency.setValueAtTime(chordNotes[i], startT);
                shimmer.frequency.setValueAtTime(chordNotes[i] * 2, startT);

                var shimmerGain = ctx.createGain();
                shimmerGain.gain.setValueAtTime(0.025, startT);
                shimmerGain.gain.exponentialRampToValueAtTime(0.0005, startT + 0.9);

                gain.gain.setValueAtTime(0.001, startT);
                gain.gain.linearRampToValueAtTime(0.11, startT + 0.03);
                gain.gain.exponentialRampToValueAtTime(0.0008, startT + 1.15);

                osc.connect(gain);
                shimmer.connect(shimmerGain);
                shimmerGain.connect(gain);
                gain.connect(ctx.destination);

                osc.start(startT);
                shimmer.start(startT);
                osc.stop(startT + 1.15);
                shimmer.stop(startT + 1.15);
            }
        } catch (e) {}
    }

    function checkAndPlayProfitMilestoneSound(dailyProfitUsd) {
        var targetTier = 0;
        if (dailyProfitUsd >= 30) targetTier = 3;
        else if (dailyProfitUsd >= 20) targetTier = 2;
        else if (dailyProfitUsd >= 10) targetTier = 1;

        if (targetTier > state.playedTierToday) {
            state.playedTierToday = targetTier;
            saveState();
            if (targetTier === 3) playHeavenlyTuneSound();
            else if (targetTier === 2) playLionRoarSound();
            else if (targetTier === 1) playPartyCelebrationSound();
        }
    }

    // =========================================================================
    // 2. CSP-SAFE DOM & SVG BUILDERS
    // =========================================================================
    function makeEl(tag, styleObj, textOrKids, clickFn) {
        var node = document.createElement(tag);
        if (styleObj) {
            var keys = Object.keys(styleObj);
            for (var i = 0; i < keys.length; i++) {
                node.style[keys[i]] = styleObj[keys[i]];
            }
        }
        if (typeof textOrKids === 'string' || typeof textOrKids === 'number') {
            node.textContent = String(textOrKids);
        } else if (Array.isArray(textOrKids)) {
            for (var j = 0; j < textOrKids.length; j++) {
                if (textOrKids[j]) node.appendChild(textOrKids[j]);
            }
        }
        if (typeof clickFn === 'function') {
            node.addEventListener('click', clickFn);
        }
        return node;
    }

    function emptyNode(node) {
        while (node && node.firstChild) {
            node.removeChild(node.firstChild);
        }
    }

    function createBrownWalletSvg() {
        var svgNS = 'http://www.w3.org/2000/svg';
        var svg = document.createElementNS(svgNS, 'svg');
        svg.setAttribute('width', '22');
        svg.setAttribute('height', '22');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.style.display = 'block';
        svg.style.flexShrink = '0';

        function addShape(tag, attrs) {
            var el = document.createElementNS(svgNS, tag);
            var keys = Object.keys(attrs);
            for (var i = 0; i < keys.length; i++) {
                el.setAttribute(keys[i], attrs[keys[i]]);
            }
            svg.appendChild(el);
        }

        addShape('polygon', { points: '4,8 8,2 19,5 17,9', fill: '#16a34a', stroke: '#14532d', 'stroke-width': '0.8' });
        addShape('polygon', { points: '6,8 11,3 21,6 19,9', fill: '#22c55e', stroke: '#14532d', 'stroke-width': '0.8' });
        addShape('circle', { cx: '13.5', cy: '5.5', r: '1.2', fill: '#bbf7d0' });

        addShape('rect', { x: '2', y: '7', width: '19', height: '14', rx: '2.8', fill: '#7c3f1d', stroke: '#451a03', 'stroke-width': '1.2' });
        addShape('rect', { x: '3.6', y: '8.6', width: '15.8', height: '10.8', rx: '1.8', fill: 'none', stroke: '#b45309', 'stroke-width': '0.7', 'stroke-dasharray': '2,1.5' });
        addShape('rect', { x: '15', y: '11.5', width: '7', height: '5', rx: '1.5', fill: '#9a3412', stroke: '#451a03', 'stroke-width': '1.1' });
        addShape('circle', { cx: '17.5', cy: '14', r: '1.1', fill: '#fbbf24' });

        return svg;
    }

    async function httpJSON(url) {
        var controller = new AbortController();
        var timer = setTimeout(function () { controller.abort(); }, 5500);
        try {
            var res = await fetch(url, {
                method: 'GET',
                headers: { 'Accept': 'application/json' },
                signal: controller.signal
            });
            clearTimeout(timer);
            if (!res.ok) return null;
            return await res.json();
        } catch (e) {
            clearTimeout(timer);
            return null;
        }
    }

    function fmtUSD(n) {
        if (!n || isNaN(n)) return '$0.00';
        if (Math.abs(n) >= 1e6) return '$' + (n / 1e6).toFixed(2) + 'M';
        if (Math.abs(n) >= 1e3) return '$' + (n / 1e3).toFixed(2) + 'K';
        return '$' + n.toFixed(2);
    }

    function fmtSignedSol(diffSol, priceUsd) {
        var sign = diffSol > 0.0001 ? '+' : diffSol < -0.0001 ? '-' : '';
        var absSol = Math.abs(diffSol);
        var absUsd = absSol * priceUsd;
        var col = diffSol > 0.0001 ? '#22c55e' : diffSol < -0.0001 ? '#ef4444' : '#cbd5e1';
        return {
            text: sign + absSol.toFixed(3) + ' SOL (' + sign + '$' + absUsd.toFixed(2) + ')',
            shortText: sign + absSol.toFixed(3) + ' (' + sign + '$' + absUsd.toFixed(1) + ')',
            color: col
        };
    }

    // =========================================================================
    // 3. STRICT SOL WALLET READER (IGNORES WHALE TABLES & RANDOM NUMBERS)
    // =========================================================================
    function scrapeWalletBalanceFromPadre() {
        if (state.manualOverrideSol !== null) {
            return state.manualOverrideSol;
        }

        try {
            // Look specifically inside the top navbar next to the "Deposit" button
            var buttons = document.querySelectorAll('button, a');
            for (var b = 0; b < buttons.length; b++) {
                var btn = buttons[b];
                if (btn.closest('#padre-v22-topbar') || btn.closest('#padre-v22-walletdrawer')) continue;
                var btnTxt = (btn.textContent || '').trim();
                if (/^Deposit$/i.test(btnTxt)) {
                    var box = btn.parentElement;
                    for (var up = 0; up < 3 && box; up++) {
                        // Look for clean standalone decimal leaves inside this navbar box
                        var leaves = box.querySelectorAll('span, div');
                        for (var l = 0; l < leaves.length; l++) {
                            if (leaves[l].children.length === 0) {
                                var leafTxt = (leaves[l].textContent || '').trim();
                                if (/^\d+\.\d{1,4}$/.test(leafTxt)) {
                                    var val = parseFloat(leafTxt);
                                    if (!isNaN(val) && val >= 0 && val < 5000) {
                                        return val;
                                    }
                                }
                            }
                        }
                        box = box.parentElement;
                    }
                }
            }
        } catch (e) {}
        return null;
    }

    // =========================================================================
    // 4. ROLLING 1HR, 6HR, 12HR & DAILY PNL SNAPSHOT ENGINE
    // =========================================================================
    function recordBalanceSnapshot(solVal) {
        var now = Date.now();
        if (state.history.length === 0 || (now - state.history[state.history.length - 1].ts) >= 60000) {
            state.history.push({ ts: now, val: solVal });
        } else {
            state.history[state.history.length - 1].val = solVal;
        }
        var cutoff = now - (16 * 3600 * 1000);
        state.history = state.history.filter(function (pt) { return pt.ts >= cutoff; });
        saveState();
    }

    function getBaselineForHoursAgo(hours, currentVal) {
        if (!state.history || state.history.length === 0) return currentVal;
        var targetTs = Date.now() - (hours * 3600 * 1000);
        var closest = state.history[0];
        for (var i = 0; i < state.history.length; i++) {
            if (state.history[i].ts <= targetTs) {
                closest = state.history[i];
            } else {
                break;
            }
        }
        return closest ? closest.val : currentVal;
    }

    // =========================================================================
    // 5. TOP HUD & CLEAN WALLET POPUP
    // =========================================================================
    var elWalletSol = makeEl('span', { fontWeight: '900', fontSize: '14.5px', color: '#ffffff' }, '-- SOL');
    var elWalletUsd = makeEl('span', { fontSize: '12px', color: '#94a3b8', marginLeft: '4px' }, '');

    var elPnl1h = makeEl('span', { fontWeight: '800', fontSize: '13px', color: '#cbd5e1' }, '0.000 ($0.0)');
    var elPnl6h = makeEl('span', { fontWeight: '800', fontSize: '13px', color: '#cbd5e1' }, '0.000 ($0.0)');
    var elPnl12h = makeEl('span', { fontWeight: '800', fontSize: '13px', color: '#cbd5e1' }, '0.000 ($0.0)');
    var elPnlDaily = makeEl('span', { fontWeight: '900', fontSize: '13.5px', color: '#cbd5e1' }, '0.000 SOL ($0.00)');

    var btnWalletIcon = makeEl('div', {
        display: 'flex', alignItems: 'center', gap: '8px',
        background: 'rgba(124, 63, 29, 0.25)', border: '1px solid #b45309',
        borderRadius: '8px', padding: '5px 11px', cursor: 'pointer'
    }, [
        createBrownWalletSvg(),
        elWalletSol,
        elWalletUsd
    ], function () {
        walletDrawer.style.display = walletDrawer.style.display === 'none' ? 'block' : 'none';
        renderWalletDrawer();
    });
    btnWalletIcon.title = 'Click to view overall balance & test profit sounds';

    var elDrawerOverallBalance = makeEl('div', {
        fontSize: '25px', fontWeight: '900', color: '#ffffff', marginTop: '4px', letterSpacing: '0.3px'
    }, '--');
    var elHoldingsList = makeEl('div', { marginTop: '8px' });

    var inpManualSol = makeEl('input', {
        background: '#0b0d13', border: '1px solid #334155', color: '#ffffff',
        borderRadius: '5px', padding: '4px 7px', fontSize: '11px', width: '85px', display: 'none'
    });
    inpManualSol.type = 'number';
    inpManualSol.step = '0.01';
    inpManualSol.placeholder = '0.30';

    var btnFixSol = makeEl('button', {
        background: '#1e293b', color: '#94a3b8', border: '1px solid #334155',
        borderRadius: '5px', padding: '3px 7px', fontSize: '10px', fontWeight: '700', cursor: 'pointer'
    }, 'Fix SOL', function () {
        if (inpManualSol.style.display === 'none') {
            inpManualSol.value = liveSolBalance !== null ? liveSolBalance : 0.30;
            inpManualSol.style.display = 'inline-block';
            btnFixSol.textContent = 'Apply';
        } else {
            var v = parseFloat(inpManualSol.value);
            if (!isNaN(v) && v >= 0) {
                state.manualOverrideSol = v;
                state.dailyStartSol = v;
                state.history = [{ ts: Date.now(), val: v }];
                saveState();
                refreshPortfolioAndPnL();
            } else {
                state.manualOverrideSol = null;
                saveState();
                refreshPortfolioAndPnL();
            }
            inpManualSol.style.display = 'none';
            btnFixSol.textContent = 'Fix SOL';
        }
    });

    var walletDrawer = makeEl('div', {
        position: 'fixed', top: '98px', left: '50%', transform: 'translateX(-50%)',
        zIndex: '2147483647', display: 'none', width: '400px', maxWidth: '95vw',
        background: 'rgba(12, 14, 22, 0.98)', border: '1.5px solid #b45309',
        borderRadius: '12px', padding: '14px 16px', color: '#f8fafc', fontSize: '12px',
        fontFamily: 'Segoe UI, Roboto, monospace', boxShadow: '0 18px 45px rgba(0,0,0,0.95)'
    }, [
        makeEl('div', {
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            borderBottom: '1px solid #262936', paddingBottom: '8px', marginBottom: '10px'
        }, [
            makeEl('div', { display: 'flex', alignItems: 'center', gap: '7px' }, [
                createBrownWalletSvg(),
                makeEl('span', { fontWeight: '900', color: '#fbbf24', fontSize: '13px' }, 'WALLET & HELD COINS')
            ]),
            makeEl('div', { display: 'flex', alignItems: 'center', gap: '6px' }, [
                inpManualSol,
                btnFixSol,
                makeEl('span', { cursor: 'pointer', color: '#94a3b8', fontWeight: '900', fontSize: '15px', padding: '0 4px' }, '✕', function () {
                    walletDrawer.style.display = 'none';
                })
            ])
        ]),

        makeEl('div', {
            background: '#151824', border: '1px solid #262936', borderLeft: '4px solid #22c55e',
            borderRadius: '9px', padding: '12px 14px', marginBottom: '10px'
        }, [
            makeEl('div', { fontSize: '10.5px', fontWeight: '800', color: '#94a3b8', letterSpacing: '0.5px' }, 'OVERALL PORTFOLIO BALANCE'),
            elDrawerOverallBalance
        ]),

        makeEl('div', { fontSize: '10.5px', fontWeight: '800', color: '#94a3b8', borderBottom: '1px solid #222634', paddingBottom: '5px' },
            'COINS HELD IN WALLET'
        ),
        elHoldingsList,

        // Quick Sound Preview Buttons
        makeEl('div', { display: 'flex', gap: '6px', marginTop: '12px' }, [
            makeEl('button', {
                flex: '1', background: '#1e293b', color: '#fbbf24', border: '1px solid #334155',
                borderRadius: '6px', padding: '5px', fontSize: '10px', fontWeight: '800', cursor: 'pointer'
            }, '🎉 $10 Party', playPartyCelebrationSound),
            makeEl('button', {
                flex: '1', background: '#1e293b', color: '#f97316', border: '1px solid #334155',
                borderRadius: '6px', padding: '5px', fontSize: '10px', fontWeight: '800', cursor: 'pointer'
            }, '🦁 $20 Lion', playLionRoarSound),
            makeEl('button', {
                flex: '1', background: '#1e293b', color: '#38bdf8', border: '1px solid #334155',
                borderRadius: '6px', padding: '5px', fontSize: '10px', fontWeight: '800', cursor: 'pointer'
            }, '✨ $30 Heaven', playHeavenlyTuneSound)
        ])
    ]);
    walletDrawer.id = 'padre-v22-walletdrawer';

    function renderWalletDrawer() {
        var solVal = liveSolBalance !== null ? liveSolBalance : 0.30;
        var solUsd = solVal * liveSolPrice;

        elDrawerOverallBalance.textContent = fmtUSD(solUsd) + ' • ' + solVal.toFixed(3) + ' SOL';

        emptyNode(elHoldingsList);
        elHoldingsList.appendChild(makeEl('div', {
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            background: '#0b0d13', border: '1px solid #222634', borderRadius: '7px',
            padding: '8px 10px', marginTop: '6px'
        }, [
            makeEl('div', null, [
                makeEl('div', { fontWeight: '900', color: '#ffffff', fontSize: '12.5px' }, 'SOL (Solana)'),
                makeEl('div', { fontSize: '10.5px', color: '#94a3b8' }, solVal.toFixed(3) + ' SOL')
            ]),
            makeEl('div', { fontWeight: '900', color: '#22c55e', fontSize: '13px' }, fmtUSD(solUsd))
        ]));
    }

    var inpStart = makeEl('input', {
        background: '#0b0d13', border: '1px solid #38bdf8', color: '#ffffff',
        borderRadius: '5px', padding: '4px 6px', fontSize: '12px', width: '70px', display: 'none'
    });
    inpStart.type = 'number';
    inpStart.step = '0.01';

    var btnSetStart = makeEl('button', {
        background: '#1e293b', color: '#38bdf8', border: '1px solid #334155',
        borderRadius: '7px', padding: '5px 10px', fontSize: '11px', fontWeight: '800', cursor: 'pointer'
    }, 'Set Start', function () {
        if (inpStart.style.display === 'none') {
            inpStart.value = state.dailyStartSol !== null ? state.dailyStartSol : (liveSolBalance || 0.30);
            inpStart.style.display = 'inline-block';
            btnSetStart.textContent = 'Save';
        } else {
            var val = parseFloat(inpStart.value);
            if (!isNaN(val) && val >= 0) {
                state.dailyStartSol = val;
                state.dailyDate = getTodayKey();
                state.playedTierToday = 0;
                saveState();
                refreshPortfolioAndPnL();
            }
            inpStart.style.display = 'none';
            btnSetStart.textContent = 'Set Start';
        }
    });

    var dailyPnlLabel = makeEl('span', { fontSize: '11.5px', fontWeight: '900', letterSpacing: '0.3px' }, [
        makeEl('span', { color: '#94a3b8' }, 'DAILY '),
        makeEl('span', { color: '#22c55e' }, 'P'),
        makeEl('span', { color: '#94a3b8' }, 'N'),
        makeEl('span', { color: '#ef4444' }, 'L'),
        makeEl('span', { color: '#94a3b8' }, ':')
    ]);

    var topBar = makeEl('div', {
        position: 'fixed', top: '44px', left: '50%', transform: 'translateX(-50%)',
        zIndex: '2147483647', display: 'flex', alignItems: 'center', gap: '10px',
        background: 'rgba(11, 13, 20, 0.97)', border: '1.5px solid #38bdf8', borderRadius: '12px',
        padding: '10px 14px', minHeight: '46px', color: '#f8fafc', fontSize: '13px',
        fontFamily: 'Segoe UI, Roboto, monospace', boxShadow: '0 8px 30px rgba(0, 0, 0, 0.85)',
        whiteSpace: 'nowrap'
    }, [
        btnWalletIcon,

        makeEl('div', { width: '1px', height: '22px', background: '#262936' }),

        makeEl('div', { display: 'flex', alignItems: 'center', gap: '4px' }, [
            makeEl('span', { color: '#ec4899', fontSize: '11px', fontWeight: '900' }, '1HR:'),
            elPnl1h
        ]),

        makeEl('div', { width: '1px', height: '22px', background: '#262936' }),

        makeEl('div', { display: 'flex', alignItems: 'center', gap: '4px' }, [
            makeEl('span', { color: '#ec4899', fontSize: '11px', fontWeight: '900' }, '6HR:'),
            elPnl6h
        ]),

        makeEl('div', { width: '1px', height: '22px', background: '#262936' }),

        makeEl('div', { display: 'flex', alignItems: 'center', gap: '4px' }, [
            makeEl('span', { color: '#ec4899', fontSize: '11px', fontWeight: '900' }, '12HR:'),
            elPnl12h
        ]),

        makeEl('div', { width: '1px', height: '22px', background: '#262936' }),

        makeEl('div', { display: 'flex', alignItems: 'center', gap: '5px' }, [
            dailyPnlLabel,
            elPnlDaily
        ]),

        inpStart,
        btnSetStart
    ]);
    topBar.id = 'padre-v22-topbar';

    function ensureMounted() {
        if (!document.body) return;
        if (!document.getElementById('padre-v22-topbar')) document.body.appendChild(topBar);
        if (!document.getElementById('padre-v22-walletdrawer')) document.body.appendChild(walletDrawer);
    }

    // =========================================================================
    // 6. MAIN REFRESH LOOP
    // =========================================================================
    async function refreshPortfolioAndPnL() {
        ensureMounted();

        var solData = await httpJSON('https://api.dexscreener.com/latest/dex/tokens/' + SOL_MINT);
        if (solData && Array.isArray(solData.pairs) && solData.pairs.length > 0) {
            var p = parseFloat(solData.pairs[0].priceUsd);
            if (!isNaN(p) && p > 0) liveSolPrice = p;
        }

        var uiBal = scrapeWalletBalanceFromPadre();
        if (uiBal !== null) {
            liveSolBalance = uiBal;
        } else if (liveSolBalance === null) {
            liveSolBalance = 0.30;
        }

        var totalUsd = liveSolBalance * liveSolPrice;

        var today = getTodayKey();
        if (state.dailyDate !== today || state.dailyStartSol === null) {
            state.dailyDate = today;
            state.dailyStartSol = liveSolBalance;
            state.playedTierToday = 0;
            saveState();
        }

        recordBalanceSnapshot(liveSolBalance);

        elWalletSol.textContent = liveSolBalance.toFixed(3) + ' SOL';
        elWalletUsd.textContent = '(' + fmtUSD(totalUsd) + ')';

        var base1h = getBaselineForHoursAgo(1, liveSolBalance);
        var base6h = getBaselineForHoursAgo(6, liveSolBalance);
        var base12h = getBaselineForHoursAgo(12, liveSolBalance);

        var fmt1h = fmtSignedSol(liveSolBalance - base1h, liveSolPrice);
        elPnl1h.textContent = fmt1h.shortText;
        elPnl1h.style.color = fmt1h.color;

        var fmt6h = fmtSignedSol(liveSolBalance - base6h, liveSolPrice);
        elPnl6h.textContent = fmt6h.shortText;
        elPnl6h.style.color = fmt6h.color;

        var fmt12h = fmtSignedSol(liveSolBalance - base12h, liveSolPrice);
        elPnl12h.textContent = fmt12h.shortText;
        elPnl12h.style.color = fmt12h.color;

        var dailyDiffSol = liveSolBalance - state.dailyStartSol;
        var dailyDiffUsd = dailyDiffSol * liveSolPrice;
        var fmtDaily = fmtSignedSol(dailyDiffSol, liveSolPrice);
        elPnlDaily.textContent = fmtDaily.text;
        elPnlDaily.style.color = fmtDaily.color;

        checkAndPlayProfitMilestoneSound(dailyDiffUsd);

        if (walletDrawer.style.display === 'block') {
            renderWalletDrawer();
        }
    }

    ensureMounted();
    refreshPortfolioAndPnL();
    setInterval(refreshPortfolioAndPnL, 5000);
})();