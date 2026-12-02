# IDv1

An ID system for short, memorable IDs that are easy to keep unique.

```sh
npm install @0001-labs/idv1
```

```ts
import { codeCandidate, codeKind } from '@0001-labs/idv1'

const candidate = codeCandidate('item')
codeKind(candidate) // 'item'
```

Use a unique constraint or a transaction to claim the candidate in your app.

## Numeric references in a message

Two agents can describe a graph using one line per fact: subject, relation, object. In this proposed text format, all three positions use the same IDv1 dictionary. Each line has three tokens separated by single ASCII spaces. LF separates lines. A final LF is optional.

Read left to right from an empty dictionary. On first use, send the literal six-character ID and give it the next number, starting at 1. On every later use, send its number in decimal with no leading zero. A six-character token is always a literal, even if all its characters are digits. A reference has one to five digits and must already have an entry. Start a new message before introducing a 100,000th distinct ID. Each message can then be decoded independently. Agents agree on what each relation means before exchanging messages.

### System architecture

System’s Tags and tools directory supplies the entity IDs. The project and its MCP app both carry the short code `SYSM`. Their IDv1s distinguish them: the project is `1Systs` and the MCP app is `1Syste`. The directory gives Review the junction `1Systs-Sy11Re-Sy12Re` (System → Reach → Review) and the tool tagged `get_inventory` the junction `1Syste-tcGi04`. The seven relation IDs below are vocabulary proposed for this example.

The first four facts show how a number can move from the object position to the subject position:

```text
1Systs rHasPt Sy11Re
1 2 Sy10Pr
3 2 Sy10Ad
3 2 Sy12Re
```

The first line assigns 1 to System, 2 to “has part” and 3 to Reach. The second adds Projects under System. The third and fourth use 3 as their subject: Reach contains Ads and Review.

The snapshot covers the System inventory’s ownership tree, relationships into or out of System, outgoing relationships of its catalogued parts, requirements marked inapplicable, and tools in its MCP catalogue. It describes architectural relationships at the time of capture. Runtime state, permissions and tool arguments belong to other messages.

| Example relation | Meaning |
| --- | --- |
| `rHasPt` | Contains the object as a direct part |
| `rNeeds` | Depends on the object |
| `rShare` | Uses a shared implementation |
| `rLocal` | Implements the object locally |
| `rOppor` | Records a potential integration |
| `rNoApp` | Marks a requirement as inapplicable |
| `rTools` | Exposes the object as an MCP tool |

<details>
<summary>Full System message — 177 facts, 2,109 ASCII bytes without a trailing LF</summary>

```text
1Systs rHasPt Sy11Re
1 2 Sy10Pr
3 2 Sy10Ad
3 2 Sy12Re
1 2 Sy10In
1 2 Sy10Sy
Sy10Us 2 Sy10Fl
1 2 Sy10Ma
1 2 Sy11Ma
1 2 Sy11Si
4 2 Sy12Co
1 2 Sy10Ci
1 2 Sy10Is
Sy12Se 2 Sy10Ap
17 2 Sy10Di
17 2 Sy10Ya
17 2 Sy11Co
1 2 9
17 2 Sy10Va
1 2 17
4 2 Sy11Au
1 2 Sy10Te
1 rNeeds 1Dragx
1 25 1Aaxxx
1 rShare Sy10De
1 28 10
1 rLocal 03Webx
1 30 03Iosx
1 25 Sy10Ne
1 25 1DSone
1 30 Sy10Au
1 28 8
1 28 Sy10Ta
1 25 02Vite
1 25 02Clou
1 30 03Clix
1 25 1Idvxx
1 25 02Litx
1 30 Sy10Se
10 28 40
1 30 03Mcpx
1Consc rOppor 1
1 30 03Apix
1 30 11
1 30 12
1 30 13
1 30 3
1 30 14
1 30 15
1 30 16
1 30 18
1 30 19
1 30 4
1 30 20
1 30 21
1 30 9
9 30 10
1 30 22
1 30 04Gmai
1 30 Sy11Se
1 30 Sy10Do
1 25 7
1 25 1Ezoxe
1 28 1Linkl
1 28 44
1 28 Sy10Co
7 28 10
7 30 43
1 30 5
1 30 Sy10Ag
1 30 23
1 30 03Nati
7 28 26
1 30 24
7 25 34
1 30 Sy11Ca
1 25 02Bomb
7 25 44
1 rNoApp Sy10Su
1 57 Sy10Sh
1 57 Sy10Af
1 57 Sy10Re
1 57 Sy10On
1 57 Sy10As
1 57 Sy11Su
1 57 Sy10Ca
1 57 1Priva
1 57 Sy10Si
1 57 Sy10If
1 2 1Syste
69 rTools tcUr01
69 70 tcDr01
69 70 tcUe02
69 70 tcUl02
69 70 tcUo01
69 70 tcUp08
69 70 tcUr02
69 70 tcPi02
69 70 tcPr03
69 70 tcUr03
69 70 tcDs04
69 70 tcGa06
69 70 tcGa07
69 70 tcGa08
69 70 tcGa09
69 70 tcGa10
69 70 tcGc07
69 70 tcGc08
69 70 tcGc09
69 70 tcGc10
69 70 tcGc11
69 70 tcGc12
69 70 tcGd01
69 70 tcGg01
69 70 tcGi04
69 70 tcGi05
69 70 tcGm03
69 70 tcGp14
69 70 tcGr01
69 70 tcGr02
69 70 tcGr03
69 70 tcGr04
69 70 tcGr05
69 70 tcGr06
69 70 tcGr07
69 70 tcGr08
69 70 tcGr09
69 70 tcGr10
69 70 tcGs10
69 70 tcGs11
69 70 tcGs12
69 70 tcGt03
69 70 tcGu01
69 70 tcGu02
69 70 tcGv01
69 70 tcGa11
69 70 tcGc13
69 70 tcGc14
69 70 tcGi06
69 70 tcGp15
69 70 tcGp16
69 70 tcGr11
69 70 tcGr12
69 70 tcGr13
69 70 tcGr14
69 70 tcGs13
69 70 tcGs14
69 70 tcUr04
69 70 tcUr05
69 70 tcGr15
69 70 tcPr04
69 70 tcPc04
69 70 tcPc05
69 70 tcPc06
69 70 tcPr05
69 70 tcGp17
69 70 tcGr16
69 70 tcDr02
69 70 tcPp05
69 70 tcPa05
69 70 tcPa06
69 70 tcPr06
69 70 tcPr07
69 70 tcPr08
69 70 tcPr09
69 70 tcPr10
69 70 tcPr11
69 70 tcPr12
69 70 tcPr13
69 70 tcPr14
69 70 tcPr15
69 70 tcPr16
69 70 tcGa12
69 70 tcGp18
69 70 tcGs15
69 70 tcUr06
69 70 tcUi03
```

</details>

[MIT license](LICENSE)
