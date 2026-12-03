# P 組活動圖兩版比較（新實測）

## 版本、範圍與工作樹

| 項目 | A：共同 repo | B：Chris 的版本 |
| --- | --- | --- |
| 本機路徑 | `C:\Users\ichit\Desktop\Dynamic-Activity-Diagrams` | `C:\Users\ichit\Desktop\dynamic-activity-diagram` |
| `origin`（fetch / push） | `https://github.com/zty0508/Dynamic-Activity-Diagrams.git` | `https://github.com/Chris951006/dynamic-activity-diagram.git` |
| 分支 | `people/B143245027/work` | `people/B143245027/work` |
| 量測基準提交 | `b39622b2b077a43f9b16910b7d4140038cb3b4bc` | `ad648901cf5b87274b6877037e298efa91fbc980` |
| 含重現腳本的提交 | `a3d6d6b57b6a2f335bc3ff6d105f0633473158dc` | 不適用；腳本放在 A |
| 比較前 `git status --short` | 無輸出，乾淨 | `?? compare_layout.py`、`?? result_branch.json`、`?? result_loop.json`、`?? result_parallel.json` |

依 [assignment.md](./assignment.md)，本次作業是 P 組 Dynamic Activity Diagrams；該檔沒有更細的驗收條件。B 的四個未追蹤檔案不是本次的程式來源或數據來源。兩版被測的程式檔均無未提交改動。`git diff --quiet b39622b a3d6d6b -- src examples` 的結束碼為 0，確認 A 的排版原始碼與所有範例在量測基準提交和含腳本提交之間沒有差異。

## 相同輸入與量測方式

本次固定使用 A 提供的 [分支](./examples/branch.json)、[迴圈](./examples/loop.json)、[平行](./examples/parallel.json)三份原始圖 JSON。A 執行 `src/layout.js` 的 `optimizeLayout`；B 執行網頁實際使用的 `web/layout.js` 中 `computeSmartLayout` 與 `web/router.js` 中 `computeSchematicRoutes`。因 B 使用 `lane`、`from`、`to` 等欄位，腳本只補上對應欄位，不更動節點、邊、順序或語意。兩版的輸出都交由 A 的 `src/metrics.js` 同一個 `measure` 函式計算幾何指標。

兩版各暖機一次，再跑五次；下表時間是同一台 Windows、Node.js v24.12.0 上的中位數。A 的計時包含內部 naive 基準計算，B 的計時包含網頁排版與路由，但不含 DOM 繪圖。因此時間只能表示這次各自程式呼叫的成本，不能當作完整網頁速度排名。兩版預設節點尺寸不同（A 148×44、B 120×50），邊長數字是各版實際輸出座標，不是同尺寸標準化後的長度。

交叉數只計真正橫向穿越；共線、相切及端點接觸不計。節點重疊計矩形內部相交配對；「穿越其他節點」計不相關節點被路線穿越的邊數。`measure` 不把邊穿過自己的起點／終點節點算進該欄，所以另查自我迴圈是否穿過自身節點。

## 本次實際結果

| 案例 | 版 | 拓樸保留／直角路由 | 交叉 | 節點重疊 | 穿越其他節點 | 邊長 | 轉折 | 中位時間 ms |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 分支（7 節點、7 邊） | A | 是／是 | 0 | 0 | 0 | 708.96 | 8 | 3.304 |
| 分支 | B 網頁 | 是／是 | 0 | 0 | 0 | 1,325 | 8 | 0.168 |
| 迴圈（5 節點、6 邊） | A | 是／是 | 0 | 0 | 0 | 1,261.44 | 16 | 3.050 |
| 迴圈 | B 網頁 | 是／是 | 1 | 0 | 0 | 957 | 6 | 0.114 |
| 平行（10 節點、11 邊） | A | 是／是 | 0 | 0 | 0 | 1,273.44 | 8 | 4.247 |
| 平行 | B 網頁 | 是／是 | 0 | 0 | 0 | 2,695 | 14 | 0.206 |

三例的兩版都保留節點 ID、邊 ID、邊方向及泳道歸屬。A 的 29 項 Node 測試本次全數通過。B 網頁程式的三例也都成功重跑；表中**所有數字均來自本次重新執行**，沒有採用 B 未追蹤的 `result_*.json` 既有輸出。

迴圈例有關鍵例外：B 的自我迴圈 `approve → approve` 被畫成 `(285, 420) → (285, 370)`，正好穿過 `approve` 節點內部。A 的同一條邊繞過節點，沒有穿越自身。B 在此例較短的邊長與較少的轉折不能單獨視為改善。B 另有 1 個依共同量測器定義的交叉。

B 的 Python 排版器 `src/layout_engine.py` 及其 `tests/test_layout.py` **未能重跑**：執行 B 的 `.venv\Scripts\python.exe -B -m unittest discover -s tests -v` 時，Windows 回報「應用程式控制原則已封鎖此檔案」；在沙箱外再試仍相同。因此本報告不聲稱 B 的 Python 測試通過，也不引用先前 `compare_layout.py` 印出的時間或 `result_*.json` 數字。B 網頁 JavaScript 的上述實測不受此限制。

## 重現步驟

1. 在 PowerShell 使用 A 的 `a3d6d6b57b6a2f335bc3ff6d105f0633473158dc`（含重現腳本）及 B 的 `ad648901cf5b87274b6877037e298efa91fbc980`，確認各自的 `HEAD` 和 `git status --short`。A 的量測基準是 `b39622b2b077a43f9b16910b7d4140038cb3b4bc`；該提交和 `a3d6d6b` 的 `src/`、`examples/` 沒有差異。B 若因 Git 擁有權檢查失敗，可對單次讀取命令加 `git -c safe.directory="C:\Users\ichit\Desktop\dynamic-activity-diagram" -C "C:\Users\ichit\Desktop\dynamic-activity-diagram" ...`，不需改全域設定。
2. 切到含腳本的 A 根目錄，執行 `node tests/compare-versions.mjs "C:\Users\ichit\Desktop\dynamic-activity-diagram"`。此腳本讀取 B 的已追蹤網頁原始碼，不寫入 B；每個案例輸出一行 JSON，含幾何指標、時間和迴圈路徑。
3. 在 A 根目錄執行 `npm.cmd test`。PowerShell 可能擋住 `npm.ps1`；用 `npm.cmd` 即可。
4. 若要驗證 B 的 Python 測試，須先在可執行其 Python 的環境中執行 `.venv\Scripts\python.exe -B -m unittest discover -s tests -v`，並另行回報結果；該項不在本次已驗證範圍。

上述程式與幾何檢查不需要手動操作網頁。若老師要求畫面可讀性判斷，請分別在兩版網頁載入這三份同樣的圖（B 需要用其資料格式轉換後載入），截取迴圈中的 `approve` 自我連線與平行流程的完整圖，並回報瀏覽器版本和是否看得到線穿過節點；此為尚未執行的人眼檢查。

## 建議採用的改動

目前建議保留 A 的排版與路由作為共同 repo 的主實作。A 在這三例沒有交叉，迴圈能正確繞開自身節點；分支和平行例在各自預設尺寸下也產生較短路線。B 的網頁排版／路由呼叫時間較短，值得作為後續效能優化的參考，但現階段不宜整套替換 A。

若要採用 B 的具體做法，先修正其 `web/router.js` 對自我迴圈的判斷與繞線，讓路徑不進入自身節點，再用相同量測腳本檢查三例的交叉、穿越與拓樸。之後可針對 B 較快的分層及路由候選方法做局部移植，並以 A 的 29 項測試與同尺寸圖形比較作為門檻。B 的 Python 排版器需在可執行環境補測，不能以網頁結果代替其驗證。
