# XCEL Mastery 1.3

Practice missed XCEL questions in Brave or Chrome. The extension stores questions, explanations and review progress in the current browser profile. No build or server is needed.

## Install on a Mac mini

1. Sign in to GitHub, then choose **Code → Download ZIP**. Unzip and move the folder somewhere permanent. Alternatively, run `gh repo clone lemosjs/xcel-mastery`.
2. Open `brave://extensions` or `chrome://extensions` and enable **Developer mode**.
3. Select **Load unpacked** and choose the folder containing `manifest.json`.
4. Click the **XCEL Mastery** toolbar icon to open the practice deck.

Keep that folder in place. To update, replace the files there or run `git pull` in a cloned folder, then reload the extension. Uninstalling can erase saved progress.

## Move your progress

The deck starts empty. Devices do not sync. On the original Mac, open the deck and select **Export**. AirDrop the JSON backup to your Mac mini. On the Mac mini, select **Import** before starting practice. Import adds missing questions and preserves existing records. Keep the backup private.

## Study

When XCEL displays an incorrect answer on `my.xcelsolutions.com`, the extension saves the graded question and explanation. It never submits or advances the course. For older misses, revisit their feedback pages. If capture stalls, use **Reconnect XCEL** without refreshing the course.

Choose **Learning**, **Due** or **All**, then **Start quiz**. Three correct answers in a row mark a question mastered. A miss resets the streak. Reviews return after 1, 2, 4, 8, 16 and then 30 days.

Keyboard: press 1–4 to pick an answer, Enter to check it, then Enter again for the next question.

Chimes play when you check a practice answer or view results. Switch sound off and back on to hear a preview. XCEL capture stays silent.

If the embedded deck is blank, click **Full page** or use the toolbar icon. Capture depends on the graded multiple-choice layout and may need updates if XCEL changes it.
