# Evaluation

How well does Smart Mail sort mail, find deadlines and answer questions? This folder measures it with numbers.

**All emails here are synthetic.** They were written for this test. Every person, address, company and amount is made up. No real mail was used.

## Run it

```
node eval/run.js              # development part (60%): use this while improving things
node eval/run.js --final      # held-back part (40%): only to report a result, never to tune
node eval/run.js --all        # both parts
node eval/run.js --details    # also list every missed and false deadline, search miss and chain
node eval/run.js --ai         # also ask the real Mail Assistant (needs ANTHROPIC_API_KEY; about a cent a run)
node eval/run.js --json       # the same numbers as JSON
```

The script runs the app's real code: `backend/Rules.js` (sorting), `backend/Extract.js` (deadlines) and `app/assistant.js` (search). With `--ai` it loads `backend/Chat.js` and calls the server's own `chat_()`, so the prompt, the email limits and code masking are the ones users get.

## Files

| File | What it is |
|---|---|
| `emails.jsonl` | 210 labelled emails, one per line |
| `questions.jsonl` | 64 Mail Assistant questions with the right answer and the emails that hold it (16 have no answer in the mail) |
| `review.csv` | One row per email to check the labels in a spreadsheet. The 30 least certain labels are at the top |
| `unsure.json` | Those 30, most uncertain first |
| `RESULTS.md` | The scores, with date and commit |
| `LABEL_CHANGES.md` | Every label changed after the emails were written, and why |
| `run.js`, `pipeline.js`, `ai.js`, `http.js` | The scorer |
| `prepare.js` | Built the files above from the written parts and locked the split (run once) |

## The labels

Each email has:

- **category**: one of the app's six: `academics` (Courses), `opportunities`, `personal` (People), `otp`, `other` (Everything else), `junk`.
- **deadline**: the one date the student must act by (submit, pay, register, apply), or, if there is none, the exam or event they must attend. `time` is filled only when the email gives one. `also` lists the other real dates.
- **replaces** and **change**: the earlier email whose deadline this one extends, postpones, prepones, reschedules, cancels or repeats. A cancelled deadline is `null`. `partial` marks a change to one paper of a timetable, where the other dates still stand.
- **action**, **kind**, **lang**, **student** (`srm`, or `other` for a made-up second college), **unsure** and **unsure_why**.

## How the data was made

1. A separate helper agent wrote the emails, labels and questions from a written brief. It was not allowed to open the app's code, so the emails are not shaped to fit the rules.
2. Claude checked all 210 labels and 64 questions by reading each email, before running the app on any of them. The changes are in `LABEL_CHANGES.md`. No person has checked the labels yet.
3. `prepare.js` drew the 60/40 split once, with a fixed seed, per category, keeping each chain of changed deadlines in one part. The split is stored in the files and is never drawn again.

## Rules

- Tune only on the development part. Run `--final` only to report a result, and log every such run in `RESULTS.md`.
- Never edit an email or label to make a score go up. Fix a label only when it is wrong by the definitions above, and log it in `LABEL_CHANGES.md`.
- The sets are small: in the held-back part one email is about 1.2 points. Read the counts, not only the percentages.
