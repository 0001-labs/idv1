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

The first four facts in the snapshot show how a number can move from the object position to the subject position:

```text
1Syste rHasPt Sy11Re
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
<summary>Full System message — 176 facts, 2,011 ASCII bytes without a trailing LF</summary>

```text
1Syste rHasPt Sy11Re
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
1Consi rOppor 1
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
1 25 1Ezoxx
1 28 1Linkx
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
1 rTools tcUr01
1 69 tcDr01
1 69 tcUe02
1 69 tcUl02
1 69 tcUo01
1 69 tcUp08
1 69 tcUr02
1 69 tcPi02
1 69 tcPr03
1 69 tcUr03
1 69 tcDs04
1 69 tcGa06
1 69 tcGa07
1 69 tcGa08
1 69 tcGa09
1 69 tcGa10
1 69 tcGc07
1 69 tcGc08
1 69 tcGc09
1 69 tcGc10
1 69 tcGc11
1 69 tcGc12
1 69 tcGd01
1 69 tcGg01
1 69 tcGi04
1 69 tcGi05
1 69 tcGm03
1 69 tcGp14
1 69 tcGr01
1 69 tcGr02
1 69 tcGr03
1 69 tcGr04
1 69 tcGr05
1 69 tcGr06
1 69 tcGr07
1 69 tcGr08
1 69 tcGr09
1 69 tcGr10
1 69 tcGs10
1 69 tcGs11
1 69 tcGs12
1 69 tcGt03
1 69 tcGu01
1 69 tcGu02
1 69 tcGv01
1 69 tcGa11
1 69 tcGc13
1 69 tcGc14
1 69 tcGi06
1 69 tcGp15
1 69 tcGp16
1 69 tcGr11
1 69 tcGr12
1 69 tcGr13
1 69 tcGr14
1 69 tcGs13
1 69 tcGs14
1 69 tcUr04
1 69 tcUr05
1 69 tcGr15
1 69 tcPr04
1 69 tcPc04
1 69 tcPc05
1 69 tcPc06
1 69 tcPr05
1 69 tcGp17
1 69 tcGr16
1 69 tcDr02
1 69 tcPp05
1 69 tcPa05
1 69 tcPa06
1 69 tcPr06
1 69 tcPr07
1 69 tcPr08
1 69 tcPr09
1 69 tcPr10
1 69 tcPr11
1 69 tcPr12
1 69 tcPr13
1 69 tcPr14
1 69 tcPr15
1 69 tcPr16
1 69 tcGa12
1 69 tcGp18
1 69 tcGs15
1 69 tcUr06
1 69 tcUi03
```

</details>

[MIT license](LICENSE)
