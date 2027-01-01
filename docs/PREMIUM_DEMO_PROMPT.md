# Master prompt for a premium product demo

**How to use this file**  
Drop it into a project, fill in whatever you know in the brief, and give your agent this instruction.

> Read PREMIUM_DEMO_PROMPT.md and execute the full production workflow in this repository. Inspect the working product, capture a real run, produce the narrated film and companion deck, and verify the exported files. Make routine creative decisions yourself. Keep going through delivery.

Everything from **Production brief** through **Delivery** is the reusable prompt. The final section documents the Ninth Signal production for reference.

## Production brief

Replace bracketed values when available. Infer missing details from the project. Treat project-specific competition rules and my explicit instructions as higher priority than these defaults.

| Input | My brief |
|---|---|
| Project | [Infer the public name from the product] |
| Audience | [Hackathon judges, prospects, technical reviewers, or another group] |
| Decision I want | [What should viewers believe or do after watching?] |
| One thing to remember | [The result people cannot get as easily today] |
| Hero workflow | [Starting situation → meaningful action → visible outcome] |
| Required proof | [Verified export, successful transaction in a sandbox, measured improvement, etc.] |
| Judging rubric | [Local file or URL, mandatory mentions, credits, disclosure rules] |
| Project location | [Current repository, app URL, platform, start command] |
| Test environment | [Local or staging, approved fixtures, login method without secret values] |
| Brand | [Logo, fonts, colors, screenshots, design guide] |
| Voice | [Default English, warm, articulate, close and conversational] |
| Music | [Default original, understated instrumental score] |
| Runtime | [Default 172 seconds, strictly below 180 seconds] |
| Outputs | [Default 16:9 MP4, PDF deck, SRT, script, evidence, QA report] |
| Output folder | [Default demo/premium, with a new version folder for each approved cut] |
| Restrictions | [Sensitive screens, publishing limits, forbidden claims, cost limits] |
| Test policy | [Follow my instructions. If I say “don't run tests,” skip automated tests and validation commands. Label any previous results as historical.] |

### Choose a production mode

Use the mode that fits the available materials and my request. If I ask for a prompt or storyboard only, deliver that document and stop. If I ask for a finished film, carry the edit through export.

- **New production.** Start with discovery. Create a fresh take, build a story around the evidence and preserve the originals.
- **New edit from existing footage.** Inventory the supplied clips, identify useful ranges and keep a list of missing shots. Reuse authentic footage when it supports the current claims. Flag old UI or outdated results.
- **Voiceover or music replacement.** Preserve the approved picture edit where possible. Work from a clean picture master. If old captions are burned in, recover the pre-caption render or rebuild the affected scenes. Never stack new captions over old ones.
- **Last-minute submission.** Preserve the last playable export. Prioritize the opening, readable evidence, complete ending, privacy and duration. Defer decorative changes that threaten delivery.

The test policy applies throughout this document, including the command examples and quality gates. When checks are skipped, identify them plainly. Never carry an earlier pass forward as a new result.

## Your assignment

Act as the director, product engineer, editor, sound designer and final reviewer. **Build the actual finished demo.** Work through capture, editing, rendering, inspection and corrections. A storyboard, a list of commands or a promise to render later is incomplete.

Make the viewer understand the problem in the opening seconds. Let them watch a meaningful decision, see the product respond, and leave with a reason to believe the result. Every scene must earn its time. Cut repeated claims, empty adjectives, feature lists and slow introductions.

Use the available project, design, speech, music and video tools. Check which tools can generate, save, join and inspect assets before committing to a workflow. Use relevant installed skills, including senior-prompt-engineer when available. Keep private credentials, service receipts and continuation files out of the presentation and public repository.

Proceed independently on reversible work. Ask one compact question when a missing decision genuinely blocks production. Continue independent work while waiting. Never publish, submit, purchase assets, clone a person's voice, or change production data without appropriate authorization.

## 1. Understand the product before writing the pitch

1. Inventory the repository, including project instructions, setup files, application entry points, core logic, client UI, persistence, integrations, tests, documentation, known limitations and submission requirements. Exclude secrets, dependency trees and unrelated generated files. Record the actual scope of the review.
2. Trace the hero workflow from the first user action through the logic that decides the outcome, the stored result, and the view or artifact that proves it. Identify what happens on invalid input, retry and completion.
3. Launch the real product in an isolated environment. Follow one happy path and one meaningful recovery path. Follow the brief's test policy and retain any permitted results. Resolve conflicts between documentation and observed behavior before scripting.
4. Read the rubric if supplied. Map each mandatory criterion to a scene and a specific piece of evidence. Check whether disclosure of AI tools or development tools is required.
5. Write a short internal editorial brief answering four questions. Who has the problem? What do they do today? What changes with this product? What can the camera prove?
6. Create a claim ledger. For each planned statement, record the source file or test, observable evidence, capture name, limitations and final timecode. Remove unsupported claims. Never turn a design goal into a measured result.

| Claim | Evidence to capture | Failure condition |
|---|---|---|
| A rejected submission preserves progress | Same counter before and after rejection, plus actual feedback | Counter changed or cannot be read |
| A result can be checked independently | Run the real verifier on the export from this take | Output belongs to another run or verification fails |
| A workflow runs offline | Exercise the relevant path with external access disabled and local services available | Hidden remote dependency, cached demo data or untested integration |

These are examples. Use claims that actually matter to this product. Never inherit the example numbers or outcomes.

## 2. Direct the story

Start with this 2:52 structure. Adjust the boundaries to the real workflow and the recorded delivery. A short, clear film wins over filling dead time. Keep the final runtime below the actual limit, including fades and audio tails.

| Time | Purpose | What the viewer should see |
|---|---|---|
| 0:00–0:12 | Hook | A specific tension or an intriguing result. Introduce the product by name. |
| 0:12–0:30 | Context | The real starting state, who is using it, and what matters on screen. |
| 0:30–0:52 | First action | One consequential choice. Show the input and immediate response. |
| 0:52–1:12 | Friction | A realistic error, ambiguity or constraint. Show how the user recovers. |
| 1:12–1:32 | Payoff | A legible before-and-after comparison from the same run. |
| 1:32–1:52 | Mechanism | Explain one distinctive technical idea with a diagram or worked example. |
| 1:52–2:13 | Wider value | A second role, downstream use or another stage of the same job. |
| 2:13–2:32 | Completion | Let the final action and resulting artifact play out. |
| 2:32–2:45 | Proof | An independent check, reopened file, persisted state or relevant measured result. |
| 2:45–2:52 | Close | Product name, one memorable takeaway and a useful next step if appropriate. |

Write the first draft at roughly 280–340 spoken words for this runtime. Read it aloud, then shorten or expand based on actual audio. Leave room for the viewer to read and think. Avoid starting with “Welcome to our revolutionary platform.” Open with the real problem.

For each shot, specify the viewer's question, intended action, required screen state, capture method, focal region, spoken line, supporting on-screen text and exit condition. Put the strongest evidence early enough that a viewer who stops halfway still understands the value.

## 3. Capture the real product with editorial control

**Default method — capture individual application states at high resolution and record short motion clips wherever motion carries meaning.** Build the timeline in post-production. This avoids waiting through sign-in, network delays, cursor hunting and retries. Distinguish edited captures from continuous real-time demonstrations.

### Choose the right source

| Product behavior | Preferred method |
|---|---|
| Dashboard, form, report, graph, status or result | High-resolution screenshots of the actual view and focused element captures |
| Dragging, drawing, live collaboration, playback or animation | Continuous video of the interaction, including a short hold before and after |
| Multi-role workflow | Separate authenticated contexts, same isolated dataset, capture each role after confirming synchronization |
| Terminal or developer tool | Run the real command, preserve its output, display a redacted excerpt with readable typography |
| Physical hardware or a mobile gesture | Native recorder or camera footage of the real device. Label emulator footage accurately. |
| Invisible algorithm | Clearly editorial diagram driven by measured or verified values from this run |

### Safe setup

1. Create a clean local or staging workspace with disposable test data. Keep a versioned take directory. Save a source revision and configuration summary without credentials.
2. Rehearse without recording. Discover real accessible names, routes, selectors, dialogs, error messages and completion signals. Confirm that the workflow can be repeated without affecting other users.
3. Authenticate off camera. Keep passwords, tokens, cookies, invite codes, keys, personal data, private paths, browser chrome and notifications outside the capture. Use test accounts and placeholders only where the product genuinely accepts them. Never place secrets in scripts or slide text.
4. Prefer avoiding sensitive surfaces altogether. If masking is needed, apply it at capture time and verify every affected screenshot and the entire affected clip. Exclude raw private exports from the deliverables.
5. Capture the first clean frame only after the app is ready, fonts are loaded and the specific required data is visible. Use an explicit state assertion after each action. Use short settle delays only for a known visual transition.

### Browser implementation pattern

Use Playwright or an equivalent tool supported by the project. Use a viewport that produces a readable layout. A useful starting point for stills is 1360 × 1180 CSS pixels at 1.5× or 2× device scale. For full-screen video, start at 1920 × 1080 and verify the actual recorded resolution. Do not shrink a whole desktop into a small corner of the frame.

Adapt this example to the application. The sample selectors are illustrative.

```js
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const dir = 'demo/premium/take-01';
await mkdir(dir + '/shots', { recursive: true });
const browser = await chromium.launch();
const log = [];
try {
  const context = await browser.newContext({
    viewport: { width: 1360, height: 1180 },
    deviceScaleFactor: 2
  });
  const page = await context.newPage();
  await page.goto(process.env.DEMO_URL);
  async function capture(name, locator, evidence) {
    await locator.waitFor({ state: 'visible' });
    await page.evaluate(() => document.fonts.ready);
    const path = dir + '/shots/' + name + '.png';
    await locator.screenshot({
      path,
      mask: [page.locator('[data-private]:visible')],
      maskColor: '#101b28'
    });
    log.push({ name, path, evidence, capturedAt: new Date().toISOString() });
  }
  const panel = page.getByRole('main');
  const submit = page.getByRole('button', { name: 'Run analysis' });
  await submit.waitFor({ state: 'visible' });
  await capture('01-before', panel, 'Ready for input');
  await submit.click();
  await page.getByText('Analysis complete', { exact: true }).waitFor();
  await capture('02-result', panel, 'Completion confirmed');
  await context.close();
} finally {
  await writeFile(dir + '/capture.json', JSON.stringify(log, null, 2));
  await browser.close();
}
```

For a changing result, verify that it belongs to the current action. A pre-existing “complete” label can produce a false pass. For randomized workflows, store the actual route, input, output and counts in a sanitized take manifest. Generate explanatory labels from that manifest. **A new recording invalidates any old scene text that depends on the previous run.**

For continuous footage, save each page's own video file and wait for the browser context to close before opening it. Switching tabs does not automatically combine recordings. Confirm the correct source for every angle. Save raw recording time separately from final edit time. When speed matters to the claim, preserve real time or label the acceleration.

### Decide what the camera must prove

Before recording, finish this sentence for every major claim. “A skeptical viewer will believe this when they see ______.” If you cannot fill the blank with an observable event or artifact, narrow the claim.

| Viewer needs to judge | Capture decision | Editing boundary |
|---|---|---|
| Ease of use | Show the starting screen, actual control and immediate response in one view. | Keep all required steps visible. |
| Speed | Record the trigger and completion in one uninterrupted take with a reliable clock. | Never use a shortened wait to support a speed claim. |
| Accuracy | Show a known input, expected result and actual output, plus the basis for comparison. | A single example supports a demonstration, not a general accuracy rate. |
| Persistence | Save, close or reload, then reopen the same item. | Preserve a safe, recognizable identifier across the cut. |
| Collaboration | Record both participants against the same workspace. Align views using a shared event. | Use split screen only when both views are readable. |
| Recovery | Capture the failure message, corrective action and retained work. | Show what was lost if recovery is partial. |
| Automation | Record the user trigger, system work and resulting artifact. | Disclose manual steps, simulated services and time compression. |

### Copy this shot sheet for each scene

```yaml
shot_id: S04
chapter: Recovery
viewer_question: What happens if I make a mistake?
claim: The last accepted change survives a rejected input.
take_id: take-01
source_type: continuous_clip
source_file: clips/S04-recovery.mp4
precondition: One accepted item is visible in the list.
action: Submit an incomplete second item.
wait_for: The validation message appears and the first item remains visible.
focus: Keep the error and the accepted item in the same crop.
privacy: Use fictional item names and exclude account navigation.
spoken_line: The form tells me what is missing. My first entry is still here.
screen_headline: Saved work stays in place
planned_duration_seconds: 7
source_in_ms: null
source_out_ms: null
final_start_ms: null
final_end_ms: null
fallback: If the entry disappears, remove the preservation claim.
```

Replace all example content with project evidence. Leave unknown timings empty until the recording exists. Use the same shot ID in the capture log, edit list and evidence table so a replacement shot is easy to trace.

### Direct the interaction

1. Hold the starting state for roughly one second before the first meaningful action. Record an extra second or two after completion. These handles let the editor adjust pacing without freezing moving UI.
2. Show where the action happens. For pointer-driven footage, move deliberately toward the target, pause briefly, click once and move away from important feedback. For keyboard workflows, preserve visible focus and show a shortcut label only when it was actually used.
3. Keep the same item, theme, window size, zoom and scroll position across related shots. When switching roles, establish the new perspective with a short label.
4. When a response appears away from the trigger, show the whole layout first. Then cut to the important region while keeping a recognizable landmark in view.
5. If a live result depends on a slow service, record the full operation. Keep the source, mark the omitted interval and label the edited jump when elapsed time matters.
6. Retake a failed shot from a known starting state. If a new take changes downstream data, replace every dependent crop, number, spoken line and slide together.

## 4. Build the visual presentation

- Extract the project's real colors, typography, iconography and layout conventions. Choose a background, foreground, muted text and one accent with strong contrast. Keep brand details consistent from the opener to the final card.
- Work on a 1920 × 1080 canvas. Start with 96–110 px side margins, a quiet chapter header, a central evidence area and a dedicated lower caption lane around y=950–1050. Adjust for two-line captions. Keep important UI outside that lane.
- Start with 76–110 px headlines, 32–44 px supporting text and 38–46 px captions. Measure rendered text widths, wrap deliberately and test on a phone-sized preview. Enlarge cropped evidence when the original UI text is too small.
- Use a few recurring compositions. Pair a short statement with a real product crop. Use a full-width result for the payoff. Place before and after states at the same scale. Use a diagram for the one mechanism that deserves explanation.
- Give each scene one visual priority. A caption carries the speech. A headline gives the viewer a reason to look. Avoid displaying the complete narration twice.
- Use short dissolves around 0.15–0.30 seconds between different compositions. Use direct cuts for state changes where viewers need to compare values. Animate diagrams only when the motion explains order, scale or causality.
- Keep the UI faithful. Do not redraw a fake control, progress bar, success state, customer quote or analytics chart and present it as product evidence. Clearly separate editorial chapter indicators from the app.
- Export 10–14 clean presentation slides as a PDF from the same compositions. Select stable evidence frames, omit transient animation states, and make each slide understandable without narration. Provide an editable deck too when requested.

## 5. Direct a natural professional voiceover

Use the available Sound speech workflow or a user-approved narration source. If a human recording is supplied, preserve its identity. Never imply synthetic narration was performed by a hired human.

**Voice direction to use**

> Explain this to one curious person sitting beside you. Sound experienced, relaxed and genuinely interested in the result. Use a close, clean studio perspective. Keep the pacing conversational. Let the listener absorb each meaningful number. Lift your energy slightly when the result appears and land the final line calmly. Leave natural breaths. Avoid commercial-announcer intensity, exaggerated excitement, singsong cadence and mechanical pauses. Record dry speech only.

1. For an open role, audition two suitable voices when available. Compare warmth, clarity, believable emphasis, technical terms, numbers and sentence endings. Keep one voice and consistent settings across all chapters.
2. Prepare a pronunciation list for the product name, acronyms, symbols and unusual terms. Write numbers as spoken words for synthesis where helpful. Captions may use equivalent digits for readability.
3. Generate coherent sections of roughly 15–20 seconds, with several related phrases per section. Let each sentence fit naturally. Use timed script rows when supported. Treat requested timings as estimates until you inspect the waveform.
4. Listen to every take against the written script. Detect extra invented phrases, omitted words, changes of speaker, garbled numbers, wrong pronunciations, clipped consonants and awkward breaks. Audition every edited join.
5. Keep the source originals private. Trim working copies at quiet boundaries with short fades. Preserve the opening consonant and final syllable. If a line does not fit, shorten it or extend its scene within the overall budget. Never crush the ending or speed the entire narration to force a fit.
6. If natural speech generation is genuinely unavailable, document the blocker and finish the visual edit, aligned script and music where possible. Do not quietly substitute an old robotic system voice.

## 6. Compose and mix the score

Generate an original instrumental score separately from narration using Sound. Honor the user's specified music workflow or provided authorized recording. Never fetch a commercial track or imitate a recognizable hook.

**Example direction for a premium technology demo**

> Original instrumental underscore, 88 BPM. Sparse felt piano, soft glassy synth plucks, warm sustained chords and a rounded bass pulse. Leave generous space for speech. Begin with curiosity, introduce a gentle ticking rhythm as the workflow develops, lift the harmony at the main reveal, then resolve softly under the final line. Stable dynamics, no vocals, no aggressive drops, no distracting lead melody. Leave a clean musical tail.

Adapt the palette to the product and audience. Request enough duration for the full edit. Keep speech centered and music stereo. Work at 48 kHz. Use a gentle high-pass filter if needed, smooth voice levels across takes and avoid aggressive noise reduction.

Start the music about 13–18 dB below the voice and adjust by ear. Use subtle sidechain compression or volume automation during speech. Try 30–50 ms attack and 400–700 ms release. Avoid pumping between words. Fade the bed naturally over the closing seconds.

Target roughly −18 to −16 LUFS integrated for the finished mix, with true peak at or below −1 dBTP. Measure the encoded MP4. Check headphones, a small speaker or a mono preview. The product name, numbers and final sentence must remain intelligible.

## 7. Make one timeline authoritative

**Audio placement, burned-in captions, exported subtitles and QA must all consume the same final cue records.** Separate raw capture timestamps from the edit. Do not calculate captions independently from initial scene marks.

For each phrase, keep its source file, source in/out points, proposed destination, associated visual, final text and chapter. Align to the spoken words using forced alignment when available, or waveform inspection plus listening. Silence detection helps locate cuts but cannot confirm the actual words.

```json
{
  "id": "proof-02",
  "chapter": 9,
  "source": "voice/chapter-09.wav",
  "sourceInMs": 5900,
  "sourceOutMs": 10460,
  "proposedStartMs": 157750,
  "startMs": 157750,
  "endMs": 162310,
  "visual": "verified-export",
  "text": "The verifier rebuilds each puzzle and checks every answer."
}
```

Use integer milliseconds or sample counts to avoid accumulated rounding error. For separate spoken clips, use a default gap of 400 ms. Preserve natural flow within a continuous spoken sentence. Subtitle line breaks do not require inserting new silence.

```python
from math import ceil

def schedule(cues, fps=30, gap_ms=400, total_ms=172000):
    cursor = 0
    for cue in cues:
        length = cue["sourceOutMs"] - cue["sourceInMs"]
        assert length > 0
        start = max(cursor, cue["proposedStartMs"])
        end = start + length
        if end > total_ms - 600:
            raise ValueError("Re-edit the script or scene. Do not trim speech.")
        cue.update(startMs=start, endMs=end,
                   firstFrame=ceil(start * fps / 1000),
                   stopFrame=ceil(end * fps / 1000))
        cursor = end + gap_ms
    return cues
```

After scheduling, inspect **every** moved cue against its visual. Move the visual or rewrite the segment if the action no longer matches. Print and save the timeline after adjustments. Never clamp an end time while leaving the audio longer.

- Place the source audio at the scheduled sample index. At 48 kHz, each millisecond is 48 samples.
- Use half-open intervals. A caption is visible from firstFrame inclusive to stopFrame exclusive. In FFmpeg, use a frame predicate such as `gte(n,firstFrame)*lt(n,stopFrame)` with the actual integer values substituted.
- Render captions once. Disable any temporary capture-time narration overlay. Keep authentic product messages visible.
- Export SRT from the same start and end milliseconds. Use UTF-8. Keep phrases short and readable, with no more than two lines. Never truncate captions with an ellipsis to solve overflow.
- Measure text width and reading speed. Aim for about 15–20 characters per second where practical. Split a dense sentence at a natural phrase boundary and align both parts to the actual delivery.
- Confirm there are no clipped samples, double voices, overlapping subtitles, orphaned captions, accidental blank frames or unexplained dead time.

## 8. Render reproducibly

Use a scripted pipeline. Playwright, Pillow or browser-rendered layouts, NumPy and FFmpeg are sufficient for this style. Choose equivalent tools when they better fit the project. Keep the original take intact and render revisions separately.

```text
demo/premium/take-01/
  capture.json          sanitized action and evidence log
  shots/                real interface captures
  clips/                real motion recordings where needed
  frames/               composed scenes and transitions
  marks.json            final speech and caption timeline
  scenes.json           visual start frames and source references
  narration.txt         words actually spoken
  captions.srt          standalone subtitles
  PROJECT-DEMO.mp4      final narrated film
  PROJECT-DECK.pdf      standalone presentation
  Review.png            contact sheet from the encoded video
  QA.md                 measured results and limitations
  scripts/              capture, mix, composition, encoding and QA
```

Store private audio session files and raw data outside the public release bundle. Resolve paths relative to scripts. Detect tool locations and fonts. Avoid hardcoded personal paths, test passwords and old timestamps. Include dependency versions and a short rebuild guide.

Render H.264, 1920 × 1080, constant 30 fps, yuv420p, AAC stereo at 48 kHz, 192–256 kbps and fast-start metadata. Start around CRF 16–18 for sharp text. Avoid repeated lossy encoding. If only the audio changes, remux with video stream copy. Confirm both streams cover the intended ending.

Example final encode for a completed, captioned picture master and a finished stereo mix:

```sh
ffmpeg -i picture-master.mov -i mix.wav -map 0:v:0 -map 1:a:0 -c:v libx264 -preset medium -crf 17 -pix_fmt yuv420p -r 30 -c:a aac -ar 48000 -ac 2 -b:a 224k -movflags +faststart PROJECT-DEMO.mp4
```

Use actual generated paths. Do not apply an automatic shortest-stream cutoff that silently drops the final words. Fix length mismatches at the source.

## 9. Quality gates before delivery

Apply the brief's test policy first. Run permitted checks on the **final exported file**, including after remuxing. If a check fails, correct the underlying problem and repeat affected checks where authorized. Report skipped checks.

```sh
ffprobe -v error -show_entries format=duration,size:stream=codec_name,width,height,r_frame_rate,nb_frames,duration,sample_rate,channels -of json PROJECT-DEMO.mp4
ffmpeg -v error -xerror -i PROJECT-DEMO.mp4 -f null -
ffmpeg -hide_banner -i PROJECT-DEMO.mp4 -vn -af ebur128=peak=true -f null -
ffmpeg -hide_banner -i PROJECT-DEMO.mp4 -vn -af volumedetect -f null -
ffmpeg -i PROJECT-DEMO.mp4 -vf "fps=1/10,scale=480:-2,tile=3x6" -frames:v 1 Review.png
```

| Check | Required evidence |
|---|---|
| Runtime | Strictly within the limit. Compare actual video and audio durations to the plan. |
| Picture | Correct aspect ratio, frame rate, color format, legible text and successful decode. |
| Audio | Correct channel count, measured loudness and peak, clean joins, no missing dialogue. |
| Timing | Every cue has a positive duration, correct order, no unwanted overlap and valid frame bounds. |
| Captions | Compare the actual caption lane of every frame with expected visibility. Check the wording separately. |
| Visual truth | Inspect a midpoint for each cue and frames on both sides of important cuts. Verify numbers, selections and outcomes against the take manifest. |
| Privacy | Review full footage and generated slides for credentials, identifiers, private paths and notifications. |
| Product | Follow the test policy. Keep any authorized results with the build and distinguish them from historical evidence. |
| Presentation | Open the PDF, check every slide, confirm stable frames and readable evidence. |
| Final viewing | Watch and listen end to end at normal speed. Check the opening, quiet sections, proof and final tail again. |

For an automated caption check, reserve a dark caption-only region and decode it as small grayscale frames. Calibrate the brightness threshold using known caption-on and caption-off frames. Compare measured visibility to the scheduled frame interval. If the background changes, compare against an uncaptioned master or rendered text mask instead. Inspect every mismatch. A brightness check proves visibility only. It cannot establish word accuracy or lip sync.

### Fix common failures decisively

| Symptom | Corrective action |
|---|---|
| Voice sounds stiff | Reconsider casting, rewrite as conversational speech and direct shorter coherent takes. |
| Generated speech adds words | Listen against the transcript. Remove unwanted material at clean boundaries or replace the unusable section when permitted. |
| Captions drift later in the film | Rebuild from the final audio edit list and stop using raw recording marks. |
| Single-frame caption disagreement | Convert milliseconds to integer frame intervals once and use the same bounds in encoding and QA. |
| Viewer cannot read the UI | Crop the actual evidence, enlarge it and hold it longer. Remove competing text. |
| Second browser view is missing | Export its own recording or capture the synchronized state directly from that context. |
| Music disappears or becomes mono | Verify the channel layout after mixing. Center the mono voice in stereo before mixing and probe the final AAC stream. |
| Output exceeds the limit | Remove redundant scenes and rewrite long lines first. Preserve the proof and intelligibility. |
| New run contradicts the slide | Rebuild dependent text and graphics from the new manifest. Recheck related narration. |
| Proof fails | Show the real limitation, repair an authorized issue or remove the unsupported claim. Never manufacture a pass. |

## 10. Delivery

### Prepare the handoff

Keep a small submission folder separate from the production workspace. Include only the approved MP4, deck, subtitles and any files explicitly required by the submission rules. Keep source recordings, intermediate frames, service metadata, credentials, private exports and internal review notes out of that folder.

Write a short production note alongside the working files. It should let a future editor answer these questions without reconstructing the entire session.

| Question | Record |
|---|---|
| Which file should I submit? | Exact relative path and version of the approved cut |
| What changed? | A short revision summary and the previous usable export |
| Which take proves the result? | Take ID, relevant shot IDs, source revision and sanitized evidence |
| What can I change independently? | Voice, music, subtitle styling, card text or individual scenes, with dependencies |
| What must be rebuilt together? | Data-dependent labels, matching visuals, timed narration, captions and deck |
| What was checked? | Current observations, commands actually run, skipped checks and remaining risks |
| What rights or disclosures apply? | Supplied material, generated narration, music provenance and required credits |

### Revision instructions for a future editor

- **Change one spoken line.** Locate the matching cue and source segment. Replace the line, update the transcript and measure its new duration. If it no longer fits, shift dependent shots and captions together. Preserve the closing tail.
- **Replace one screenshot.** Keep its crop, scale and visual anchor consistent. Check whether any visible values changed. Update the corresponding slide and spoken comparison if necessary.
- **Change only the music.** Preserve the dialogue timing. Rebuild the stereo mix and replace the audio stream without re-encoding a compatible approved picture master.
- **Create a shorter cut.** Duplicate the timeline. Preserve the hook, one complete user action, one convincing result and the close. Remove whole secondary beats before shortening pauses inside sentences. Regenerate subtitles for the shorter edit.
- **Create a vertical cut.** Recompose the evidence for 9:16. Stack the headline and product detail, enlarge the active control and keep captions clear of platform overlays. A center crop of a wide dashboard can remove the result.

Lead with a working link to the final MP4. Then link the deck, preview, subtitles, narration, timing file and QA report. Include a compact table with measured duration, resolution, frame rate, audio format, cue count, discrepancies, tests and verified outcome. Identify synthetic speech, edited capture sequences, material assumptions, missing checks and unresolved limitations.

Include the exact rebuild commands for this project. Keep the final presentation easy to find. Do not publish it externally unless asked.

**Definition of done** — A viewer can understand the problem, follow a real use case, see the outcome, and understand why the evidence supports it. The film plays cleanly, meets the deadline, and can be rebuilt without guessing.

---

## Reference production — how Ninth Signal was made

This section describes the original project. Its values are historical results, not acceptance results for another project.

The premium cut used **high-resolution browser captures assembled into an edited presentation**. It included sequential captures of the real replay animation. The previous continuous browser recording remained separate.

| Stage | Original implementation |
|---|---|
| Capture | [capture.mjs](../demo/premium/capture.mjs) started a local kiosk with a temporary database, drove nine contributions, captured incorrect input and hints, followed spectator progress, and ran the export verifier off camera. |
| Narration | Nine 19-second Sound takes used one selected voice. Individual phrases were auditioned, trimmed and rescheduled. [pauses.py](../demo/premium/pauses.py) helped locate quiet edit points. |
| Sound design | [mix.py](../demo/premium/mix.py) assembled 50 spoken cues, generated the final marks and SRT, centered the voice, and ducked the original 172-second score beneath it. |
| Composition | [art.py](../demo/premium/art.py) composed the real captures into nine chapters using Pillow, brand colors, orbit graphics and a worked numerical example. |
| Assembly | [encode.py](../demo/premium/encode.py) selected 13 PDF slides, built short dissolves, burned captions using integer frame numbers and encoded the MP4. |
| Verification | [qa.py](../demo/premium/qa.py) checked the caption lane, produced the review sheet and measured runtime and audio. The product test suite ran separately. |

**Recorded outcome** — 2:52, 1920 × 1080, 30 fps, 5,160 frames, AAC stereo at 48 kHz, 50 narration cues, minimum gap 420 ms, zero caption visibility mismatches, 46 project tests passed and nine verified signals. See the [actual QA report](../demo/premium/QA.md).

### Rebuild the existing Ninth Signal cut

Run from the repository root in PowerShell with the existing source takes, stills, verifier output and Windows fonts available. The scripts use Python with Pillow and NumPy, FFmpeg and FFprobe. Rebuilding in place updates generated files, so preserve the approved cut first.

```powershell
Set-Location demo/premium
python mix.py
python art.py
python encode.py
python qa.py
```

**Fresh capture warning** — Running `node capture.mjs` separately requires Playwright Core, Chromium and the application's Node runtime. It creates a new randomized mission and overwrites named shots. The original presentation hardcodes the first route and Exit A in its artwork. Update those labels from the new guided-route evidence and review all affected scenes before encoding. The existing mix scripts reuse saved audio and do not generate new narration for another project.

When adapting this workflow, carry over the production method, then rebuild the story and evidence around the new product.
