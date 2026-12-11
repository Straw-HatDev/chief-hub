from __future__ import annotations

import asyncio
import random
import time
from typing import Any

from google import genai
from google.genai import types

from backend.config import DEFAULT_GEMINI_MODEL, IDEA_BATCH_SIZE
from backend.database import (
    create_script,
    get_existing_titles,
    get_settings,
    get_vault_metrics,
)
from backend.models import GeneratedScriptSchema, ScriptRecord
from backend.telemetry import telemetry

# ---------------------------------------------------------------------------
# Combinatorial Contrarian Script Library (28+ hooks & full 4-act blueprints)
# ---------------------------------------------------------------------------
HOOK_BLUEPRINTS: list[dict[str, Any]] = [
    {
        "title": "The Invisible Decade Advantage",
        "angle": "Disappearing from social validation for 1,000 days compresses ten years of status climbing into one silent leap.",
        "hook": "Nobody who changed their bloodline did it while posting daily updates for applause.",
        "doubt": "Your circle thinks you fell off because you stopped showing up to empty distractions.",
        "rule_headline": "MONK MODE BEATS NOISE",
        "rule_sub": "Zero announcements until the leverage is undeniable",
        "timeline_from": "YEAR 01",
        "timeline_to": "YEAR 03",
        "counter_label": "ASYMMETRIC EQUITY",
        "counter_from": "$0",
        "counter_to": "$750,000",
        "payoff": "Suddenly the same people calling you antisocial ask how you got so lucky.",
        "highlights": ["bloodline", "applause", "leverage", "lucky"],
    },
    {
        "title": "Why Busy People Stay Broke",
        "angle": "Motion feels virtuous, yet high-leverage thinkers eliminate 90% of fake urgency to attack one asymmetric bet.",
        "hook": "Being exhausted at six PM is not proof of ambition—it is proof you have no leverage.",
        "doubt": "The herd worships packed calendars because busyness hides the fear of building something real.",
        "rule_headline": "LEVERAGE OVER EFFORT",
        "rule_sub": "One scalable system out-earns 4,000 frantic hours",
        "timeline_from": "40 HR/WK",
        "timeline_to": "24/7 ENGINE",
        "counter_label": "OUTPUT PER HOUR",
        "counter_from": "$28",
        "counter_to": "$4,200",
        "payoff": "Calm builders own the clock while frantic workers rent it out by the day.",
        "highlights": ["exhausted", "leverage", "system", "clock"],
    },
    {
        "title": "The Anti-Consensus Paycheck",
        "angle": "If everyone agrees an opportunity is safe, the upside has already been priced out by herd competition.",
        "hook": "The moment a career path looks safe to your neighbors, the real upside is already gone.",
        "doubt": "They mock your strange obsession right up until the market rewards what they ignored.",
        "rule_headline": "CONVICTION BEFORE PROOF",
        "rule_sub": "Consensus comfort always charges a massive tax",
        "timeline_from": "DOUBT",
        "timeline_to": "MONOPOLY",
        "counter_label": "MARGIN ADVANTAGE",
        "counter_from": "4%",
        "counter_to": "82%",
        "payoff": "By the time it looks obvious, you already own the mountain.",
        "highlights": ["safe", "upside", "consensus", "mountain"],
    },
    {
        "title": "Silent Obsession Beats Talent",
        "angle": "Talented people quit when boredom hits; quiet obsessives treat repetition as an unfair moat.",
        "hook": "Gifted people lose every single year to someone slightly less smart who refuses to stop.",
        "doubt": "While everyone hops from trend to trend, they laugh at your boring repetition.",
        "rule_headline": "OUTLAST THE CROWD",
        "rule_sub": "Boredom tolerance is the rarest modern superpower",
        "timeline_from": "REP 001",
        "timeline_to": "REP 1,000",
        "counter_label": "SKILL VALUATION",
        "counter_from": "$15/HR",
        "counter_to": "$350,000",
        "payoff": "Consistency looks boring right up until it looks like magic.",
        "highlights": ["refuses", "repetition", "boredom", "magic"],
    },
    {
        "title": "Escape The Approval Economy",
        "angle": "Chasing peer approval forces median behavior; trading status today buys sovereignty tomorrow.",
        "hook": "Every dollar you spend to look impressive today steals two years of freedom from your future.",
        "doubt": "The crowd finances status symbols on credit while quietly panicking every Sunday night.",
        "rule_headline": "BUY FREEDOM, NOT PROPS",
        "rule_sub": "Live below your ego until assets pay your life",
        "timeline_from": "STATUS TRAP",
        "timeline_to": "SOVEREIGNTY",
        "counter_label": "LIQUID RUNWAY",
        "counter_from": "$400",
        "counter_to": "$500,000",
        "payoff": "Real wealth is waking up on Tuesday with nobody able to tell you where to be.",
        "highlights": ["impressive", "freedom", "sovereignty", "Tuesday"],
    },
    {
        "title": "The One-Person Empire Rule",
        "angle": "Software, media, and AI let a single disciplined operator outperform bloated twenty-person teams.",
        "hook": "You do not need permission, investors, or a giant team to print serious income anymore.",
        "doubt": "Traditional gatekeepers tell you to wait your turn in a line that moves backward.",
        "rule_headline": "CODE + DISTRIBUTION",
        "rule_sub": "Zero payroll. Infinite global reach.",
        "timeline_from": "SOLO BUILD",
        "timeline_to": "GLOBAL SCALE",
        "counter_label": "ANNUAL PROFIT",
        "counter_from": "$0",
        "counter_to": "$420,000",
        "payoff": "One sharp mind with automated tools beats a sluggish committee every time.",
        "highlights": ["permission", "automated", "profit", "committee"],
    },
    {
        "title": "Boredom Is Your Edge",
        "angle": "Dopamine addiction destroys deep focus; embracing quiet boredom unlocks top-1% cognitive output.",
        "hook": "Your biggest unfair advantage in a distracted world is sitting alone for two uninterrupted hours.",
        "doubt": "Everyone else fries their focus before nine AM scrolling strangers' highlight reels.",
        "rule_headline": "PROTECT DEEP FOCUS",
        "rule_sub": "Attention is the raw fuel behind every breakthrough",
        "timeline_from": "NOISE",
        "timeline_to": "FLOW STATE",
        "counter_label": "DEEP HOURS/YR",
        "counter_from": "45 HRS",
        "counter_to": "1,100 HRS",
        "payoff": "Master what requires patience and you will never compete with the masses again.",
        "highlights": ["uninterrupted", "attention", "patience", "masses"],
    },
    {
        "title": "Stop Negotiating With Mediocrity",
        "angle": "Lowering standards to keep comfortable friendships guarantees a life of quiet regret.",
        "hook": "Notice how nobody ever mocks you for playing small—they only mock you when you try to rise.",
        "doubt": "Mediocre rooms punish ambition because your discipline exposes their excuses.",
        "rule_headline": "OUTGROW THE ROOM",
        "rule_sub": "Protect your standards even if you walk alone",
        "timeline_from": "COMFORT",
        "timeline_to": "MASTERY",
        "counter_label": "TRAJECTORY GAP",
        "counter_from": "1X",
        "counter_to": "40X",
        "payoff": "Walk away quietly; the right rooms only open after you leave the wrong ones.",
        "highlights": ["mock", "discipline", "standards", "alone"],
    },
    {
        "title": "The Compounding Skill Stack",
        "angle": "Being top 15% in three complementary skills beats killing yourself to be top 1% in one crowded lane.",
        "hook": "Stop competing in one overcrowded lane when combining three rare skills makes you a category of one.",
        "doubt": "Specialists stay stuck waiting on bosses who understand how systems fit together.",
        "rule_headline": "STACK RARE SKILLS",
        "rule_sub": "Design + Systems + Persuasion = Unfair Monopoly",
        "timeline_from": "SKILL 1",
        "timeline_to": "STACK X3",
        "counter_label": "MARKET VALUE",
        "counter_from": "$60K",
        "counter_to": "$600,000",
        "payoff": "Do not be the best in their game—invent a game where only you hold the keys.",
        "highlights": ["category", "monopoly", "keys", "game"],
    },
    {
        "title": "Why Slow Execution Wins",
        "angle": "Obsessing over daily wins leads to burnout; patient architecture compounds quietly across years.",
        "hook": "Most people quit at month four because they expect overnight payoffs from multi-year systems.",
        "doubt": "Chasers jump ships every ninety days and always restart from zero.",
        "rule_headline": "ARCHITECT THE LONG GAME",
        "rule_sub": "Stay in the arena longer than impatience allows",
        "timeline_from": "MONTH 04",
        "timeline_to": "MONTH 36",
        "counter_label": "COMPOUND VALUE",
        "counter_from": "$1,000",
        "counter_to": "$850,000",
        "payoff": "Patience is not passive—it is ruthless consistency without applause.",
        "highlights": ["ninety", "architecture", "patience", "applause"],
    },
    {
        "title": "The Contrarian Morning Protocol",
        "angle": "Building your own asset in the first 90 minutes before checking messages flips who owns your life.",
        "hook": "If you open your inbox before building your own future, you already handed away your best hours.",
        "doubt": "The crowd wakes up reactive, drowning in other people's emergencies before breakfast.",
        "rule_headline": "CREATE BEFORE CONSUMING",
        "rule_sub": "First 90 minutes belong strictly to your equity",
        "timeline_from": "06:00 AM",
        "timeline_to": "1,095 HRS",
        "counter_label": "ASSETS SHIPPED",
        "counter_from": "0",
        "counter_to": "36",
        "payoff": "Three years of ruthless mornings changes your entire last name.",
        "highlights": ["inbox", "reactive", "equity", "mornings"],
    },
    {
        "title": "Debt-Free Risk Tolerance",
        "angle": "Keeping fixed living expenses tiny gives you the nerve to take asymmetric shots peers cannot afford.",
        "hook": "High fixed expenses turn brave thinkers into obedient employees overnight.",
        "doubt": "People upgrade their lifestyle the exact second they earn a dollar more, locking the handcuffs.",
        "rule_headline": "LOW BURN = HIGH BOLDNESS",
        "rule_sub": "Tiny overhead buys unlimited asymmetric shots",
        "timeline_from": "BURN $8K",
        "timeline_to": "BURN $2K",
        "counter_label": "RISK CAPACITY",
        "counter_from": "2 MONTHS",
        "counter_to": "5 YEARS",
        "payoff": "When nobody owns your monthly bills, you become dangerously hard to control.",
        "highlights": ["handcuffs", "overhead", "boldness", "control"],
    },
]

# Additional variations so 25+ unique titles & combinations never repeat quickly
EXTRA_ANGLES = [
    ("The Silent Operator Principle", "Execution in private removes ego friction", "Keep your moves off the feed until the scoreboard speaks.", "$0", "$320,000"),
    ("Why Credentials Are Losing Value", "Proof of work destroys paper resumes", "Nobody asks for a diploma when your live artifact already solves the problem.", "RESUME", "PROOF OF WORK"),
    ("Asymmetric Risk On Small Bets", "Cap downside to zero, let upside run", "Test ten ruthless micro-bets while others debate one safe plan for years.", "1 BET", "10 SHOTS"),
    ("The Anti-Hustle Blueprint", "Leverage replaces brute-force exhaustion", "One automated script running nightly beats forty hours of manual panic.", "MANUAL", "AUTOMATED"),
    ("Zero Permission Distribution", "Owned audiences compound forever", "Build direct trust with real buyers instead of begging algorithms or bosses.", "0 REACH", "1M REACH"),
    ("How Quiet Thinkers Outsmart Noise", "Clarity emerges when you mute the herd", "Unsubscribe from panic, study first principles, and execute with surgical calm.", "NOISE", "SIGNAL"),
    ("The Uncomfortable Truth About Luck", "Surface area creates serendipity", "Shipping relentlessly increases the odds luck hits your address.", "0 SHIPS", "100 SHIPS"),
    ("Why Validation Delays Mastery", "Praise tricks your brain into stopping early", "Never tell anyone your plan until the finished asset forces respect.", "TALK", "ARTIFACT"),
    ("Exit The Hourly Ceiling", "Productize what you know once", "Sell the outcome infinitely instead of renting your pulse per hour.", "$35/HR", "$18,000/MO"),
    ("Discipline Without Motivation", "Systems run when feelings quit", "Design your environment so winning requires less willpower than quitting.", "MOOD", "SYSTEM"),
    ("The Compounding Reputation Moat", "Deliver more than promised silently", "Quiet reliability becomes so rare that opportunities hunt you down.", "UNKNOWN", "UNDENIABLE"),
    ("Escaping Algorithmic Slavery", "Create assets, not endless distractions", "Stop feeding someone else's timeline and start owning your own infrastructure.", "CONSUMER", "OWNER"),
    ("The 4-Hour Deep Work Moat", "Most people cannot focus for 20 minutes", "Four uninterrupted hours daily puts you in a league of one.", "20 MIN", "4 HOURS"),
    ("Why Comfort Is The Real Trap", "Painless routines quietly rot potential", "Choose temporary friction today or permanent regret ten years from now.", "TODAY", "+10 YEARS"),
    ("Build In Silence, Shock In Public", "Surprise is strategic leverage", "Reveal the engine only when nobody can catch your head start.", "HIDDEN", "UNSTOPPABLE"),
    ("The Price Of Being Misunderstood", "Extraordinary paths look crazy early", "If everyone approves of your next move, you are aiming too ordinary.", "ORDINARY", "OUTLIER"),
]


def _build_fallback_script(existing_titles: set[str]) -> GeneratedScriptSchema:
    rng = random.Random()
    candidates = [b for b in HOOK_BLUEPRINTS if b["title"].strip().lower() not in existing_titles]

    if candidates:
        bp = rng.choice(candidates)
        title = bp["title"]
        angle = bp["angle"]
        hook = bp["hook"]
        doubt = bp["doubt"]
        rule_headline = bp["rule_headline"]
        rule_sub = bp["rule_sub"]
        tl_from = bp["timeline_from"]
        tl_to = bp["timeline_to"]
        cnt_label = bp["counter_label"]
        cnt_from = bp["counter_from"]
        cnt_to = bp["counter_to"]
        payoff = bp["payoff"]
        highlights = bp["highlights"]
    else:
        # Pick from extended angles + synthesize fresh variant
        ext = [e for e in EXTRA_ANGLES if e[0].strip().lower() not in existing_titles]
        if ext:
            t_name, sub_ang, hook_line, tl_f, tl_t = rng.choice(ext)
        else:
            idx = len(existing_titles) + 1
            t_name = f"The Silent Leverage Protocol #{idx}"
            sub_ang = "Asymmetric systems outperform loud effort across every time horizon"
            hook_line = "Loud effort gets applause today while silent leverage buys your entire tomorrow."
            tl_f, tl_t = "DAY 01", "YEAR 05"

        title = t_name
        angle = f"{sub_ang}. Build quiet compounding assets while the herd chases noise."
        hook = hook_line
        doubt = "Everyone scrolling distractions laughs at what they cannot immediately see."
        rule_headline = "SILENT ASYMMETRIC LEVERAGE"
        rule_sub = sub_ang
        tl_from, tl_to = tl_f, tl_t
        cnt_label = "LEVERAGE INDEX"
        cnt_from = "$0"
        cnt_to = rng.choice(["$250,000", "$500,000", "$1,000,000"])
        payoff = "Then the crowd asks for the shortcut you built while they slept."
        highlights = ["silent", "leverage", "crowds", "shortcut"]

    poses_opener = rng.choice(["nod_headphones", "walking_forward", "calm_arms_crossed"])
    crowd_mid = rng.choice(["point_and_laugh", "whisper_gossip", "scroll_phones"])

    scenes = [
        {
            "narration": hook,
            "protagonist_pose": poses_opener,
            "protagonist_emotion": "focused",
            "prop": "headphones" if poses_opener == "nod_headphones" else "none",
            "crowd_action": crowd_mid,
            "camera_motion": "slow_zoom",
            "ui_card": None,
            "highlight_words": highlights[:2],
            "sfx": "whoosh_clean",
        },
        {
            "narration": doubt,
            "protagonist_pose": "calm_arms_crossed",
            "protagonist_emotion": "skeptical",
            "prop": "none",
            "crowd_action": "scroll_phones",
            "camera_motion": "static_hold",
            "ui_card": None,
            "highlight_words": ["crowd", "distractions", "laughs"],
            "sfx": "none",
        },
        {
            "narration": f"Here is the hidden rule: {rule_headline.lower()}.",
            "protagonist_pose": "laptop_grind",
            "protagonist_emotion": "focused",
            "prop": "laptop",
            "crowd_action": "whisper_gossip",
            "camera_motion": "punch_in",
            "ui_card": {
                "template": "rule",
                "label": "THE HIDDEN RULE",
                "headline": rule_headline,
                "subtext": rule_sub,
            },
            "highlight_words": ["hidden", "rule"] + highlights[2:3],
            "sfx": "ui_pop_crisp",
        },
        {
            "narration": "Commit to quiet execution across years instead of chasing cheap applause tonight.",
            "protagonist_pose": "walking_forward",
            "protagonist_emotion": "confident",
            "prop": "none",
            "crowd_action": "point_and_laugh",
            "camera_motion": "slow_zoom",
            "ui_card": {
                "template": "timeline",
                "label": "TIME HORIZON",
                "value_from": tl_from,
                "value_to": tl_to,
                "subtext": "Compounding requires patience",
            },
            "highlight_words": ["quiet", "execution", "compounding"],
            "sfx": "whoosh_clean",
        },
        {
            "narration": f"When the math turns vertical, {cnt_from} flips straight into {cnt_to}.",
            "protagonist_pose": "presenting_chart",
            "protagonist_emotion": "confident",
            "prop": "chart",
            "crowd_action": "stare_shocked",
            "camera_motion": "shake_impact",
            "ui_card": {
                "template": "counter",
                "label": cnt_label,
                "value_from": cnt_from,
                "value_to": cnt_to,
                "subtext": "Asymmetric payoff curve",
            },
            "highlight_words": ["vertical", cnt_to],
            "sfx": "sub_bass_hit",
        },
        {
            "narration": payoff,
            "protagonist_pose": "holding_cash",
            "protagonist_emotion": "smug",
            "prop": "cash_stack",
            "crowd_action": "chase_behind",
            "camera_motion": "punch_in",
            "ui_card": None,
            "highlight_words": highlights[-1:],
            "sfx": "cash_chime",
        },
    ]

    return GeneratedScriptSchema(
        title=title,
        contrarian_angle=angle,
        hook_score=rng.randint(86, 97),
        scenes=scenes,  # type: ignore[arg-type]
    )


async def generate_contrarian_script(
    batch_index: int | None = None,
    batch_total: int | None = None,
) -> ScriptRecord:
    t0 = time.perf_counter()
    is_batch = batch_index is not None and batch_total is not None and batch_total > 1
    prefix = f"Batch {batch_index}/{batch_total}: " if is_batch else ""
    batch_cur = batch_index or 1
    batch_tot = batch_total or 1

    await telemetry.set_agent_state(
        "idea_generator",
        "FIRING",
        f"{prefix}Crafting contrarian hook...",
        activity=0.9,
        log_level="INFO" if not is_batch or batch_cur == 1 else None,
        sub_stage_updates={
            "Hook Crafter": {
                "status": "ACTIVE",
                "detail": f"{prefix}Drafting contrarian hook",
                "progress": (batch_cur - 0.8) / batch_tot,
            },
            "Angle Mutator": {
                "status": "STANDBY",
                "detail": "Waiting for hook",
                "progress": None,
            },
            "Schema Packer": {
                "status": "STANDBY",
                "detail": "Waiting for scenes",
                "progress": None,
            },
        },
        metrics_patch={"batch_current": batch_cur, "batch_total": batch_tot},
    )

    settings = get_settings()
    existing_titles = get_existing_titles()
    api_key = settings.gemini_api_key.strip()
    model_name = settings.gemini_model or DEFAULT_GEMINI_MODEL

    generated: GeneratedScriptSchema | None = None
    source = "FALLBACK"
    prompt_tokens = 0
    completion_tokens = 0
    is_fallback = True

    await telemetry.set_agent_state(
        "idea_generator",
        "FIRING",
        f"{prefix}Mutating contrarian angle ({'Gemini' if api_key else 'Procedural'})...",
        activity=0.92,
        sub_stage_updates={
            "Hook Crafter": {"status": "DONE", "detail": f"{prefix}Hook locked", "progress": 1.0},
            "Angle Mutator": {
                "status": "ACTIVE",
                "detail": f"{prefix}{'Querying ' + model_name if api_key else 'Procedural blueprint'}",
                "progress": (batch_cur - 0.4) / batch_tot,
            },
        },
    )

    if api_key:
        try:
            recent_titles = sorted(list(existing_titles))[-25:]
            prompt = (
                "You are an elite viral 9:16 vertical short-form scriptwriter.\n"
                "Niche: contrarian self-improvement, asymmetric leverage, leveling up quietly without "
                "following societal norms or blind hustle, sharp mindset reframes.\n"
                "Visual cast: one glowing cyan stick-figure protagonist contrasted against a white crowd.\n"
                "Structure: 6 to 8 punchy scenes totaling 28 to 42 seconds spoken at +8% pace:\n"
                "1) Contrarian Hook (0-4s)\n"
                "2) Crowd Doubt / Norm Contrast\n"
                "3) The Hidden Rule / Reframe (use ui_card template='rule')\n"
                "4) Time/Compounding Horizon (use ui_card template='timeline')\n"
                "5) Escalating Numerical Payoff (use ui_card template='counter' & sfx='sub_bass_hit')\n"
                "6) Role Reversal closer (sfx='cash_chime').\n"
                f"Avoid these existing titles: {recent_titles}\n"
                "Return strict JSON matching the schema."
            )

            def _call_gemini():
                client = genai.Client(api_key=api_key)
                return client.models.generate_content(
                    model=model_name,
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        response_mime_type="application/json",
                        response_schema=GeneratedScriptSchema,
                        temperature=0.95,
                    ),
                )

            response = await asyncio.to_thread(_call_gemini)
            usage = getattr(response, "usage_metadata", None)
            if usage:
                prompt_tokens = int(getattr(usage, "prompt_token_count", 0) or 0)
                completion_tokens = int(getattr(usage, "candidates_token_count", 0) or 0)

            parsed = getattr(response, "parsed", None)
            if isinstance(parsed, GeneratedScriptSchema):
                generated = parsed
            elif getattr(response, "text", None):
                generated = GeneratedScriptSchema.model_validate_json(response.text)

            if generated is not None:
                source = "GEMINI"
                is_fallback = False
        except Exception as exc:
            await telemetry.set_agent_state(
                "idea_generator",
                "FIRING",
                f"{prefix}Gemini fallback engaged ({type(exc).__name__})",
                activity=0.75,
                log_level="WARN",
            )
            generated = None

    if generated is None:
        generated = _build_fallback_script(existing_titles)
        source = "FALLBACK"
        is_fallback = True
        # Deterministic local compute/character units for telemetry accounting
        raw_chars = sum(len(s.narration) for s in generated.scenes) + len(generated.title)
        prompt_tokens = 180 + len(existing_titles) * 4
        completion_tokens = max(240, raw_chars)

    await telemetry.set_agent_state(
        "idea_generator",
        "FIRING",
        f"{prefix}Packing {len(generated.scenes)} scenes ({source})...",
        activity=0.95,
        sub_stage_updates={
            "Angle Mutator": {"status": "DONE", "detail": f"Hook {generated.hook_score}/100 ({source})", "progress": 1.0},
            "Schema Packer": {
                "status": "ACTIVE",
                "detail": f"{prefix}{len(generated.scenes)} scenes validated",
                "progress": batch_cur / batch_tot,
            },
        },
    )

    await telemetry.record_usage(
        "idea_generator",
        prompt_tokens=prompt_tokens,
        completion_tokens=completion_tokens,
        is_fallback=is_fallback,
    )

    # Fire Cyan -> Azure pulse to Script Vault
    await telemetry.emit_pulse(
        "idea_generator",
        "script_vault",
        label=f"{prefix}{generated.title[:24]}",
        particles=12,
    )

    await telemetry.set_agent_state(
        "script_vault",
        "FIRING",
        f"Validating & indexing '{generated.title}'",
        activity=0.9,
        log_level="INFO",
        sub_stage_updates={
            "Schema Validator": {"status": "ACTIVE", "detail": f"Checking {len(generated.scenes)} scenes", "progress": 0.6},
            "SQLite Indexer": {"status": "STANDBY", "detail": "Pending insert", "progress": None},
        },
    )

    t_vault = time.perf_counter()
    record = create_script(
        title=generated.title,
        contrarian_angle=generated.contrarian_angle,
        hook_score=generated.hook_score,
        scenes=generated.scenes,
        source=source,
    )

    vault = get_vault_metrics()
    vault_latency_ms = max(1, int((time.perf_counter() - t_vault) * 1000))
    await telemetry.increment_scripts_created()
    await telemetry.broadcast("script_created", record.model_dump())

    latency_ms = int((time.perf_counter() - t0) * 1000)
    is_final_in_batch = batch_cur >= batch_tot
    await telemetry.set_agent_state(
        "idea_generator",
        "COMPLETE" if is_final_in_batch else "FIRING",
        f"{prefix}Created '{record.title}' ({source})",
        activity=0.8 if is_final_in_batch else 0.9,
        latency_ms=latency_ms,
        log_level="INFO",
        sub_stage_updates={
            "Schema Packer": {
                "status": "DONE",
                "detail": f"{batch_cur}/{batch_tot} · '{record.title[:18]}'",
                "progress": 1.0 if is_final_in_batch else batch_cur / batch_tot,
            },
        },
        metrics_patch={
            "batch_current": batch_cur,
            "batch_total": batch_tot,
            "last_title": record.title,
            "last_source": source,
        },
    )
    await telemetry.set_agent_state(
        "script_vault",
        "COMPLETE",
        f"Archived '{record.title[:22]}' ({vault['scripts_unbuilt']} unbuilt)",
        activity=0.65,
        latency_ms=vault_latency_ms,
        log_level="INFO",
        sub_stage_updates={
            "Schema Validator": {"status": "DONE", "detail": f"{len(record.scenes)} scenes · {record.est_duration_sec}s", "progress": 1.0},
            "SQLite Indexer": {"status": "DONE", "detail": f"{vault['scripts_unbuilt']} unbuilt · {vault['scripts_built']} built", "progress": 1.0},
            "Dispatch Bus": {"status": "STANDBY", "detail": f"{vault['scripts_queued'] + vault['scripts_rendering']} in queue", "progress": None},
        },
        metrics_patch={
            "total": vault["scripts_total"],
            "unbuilt": vault["scripts_unbuilt"],
            "queued": vault["scripts_queued"],
            "rendering": vault["scripts_rendering"],
            "built": vault["scripts_built"],
            "auto_picked": vault["scripts_auto_picked"],
        },
    )
    return record


async def generate_contrarian_batch(count: int = IDEA_BATCH_SIZE) -> list[ScriptRecord]:
    total = max(1, int(count))
    records: list[ScriptRecord] = []
    for idx in range(1, total + 1):
        rec = await generate_contrarian_script(batch_index=idx, batch_total=total)
        records.append(rec)
    return records
