Interview notes: the money logic (stage 2)

Study notes for explaining the domain code in apps/api/src/domain/. Polish version below.

1. Money is stored as whole grosze
   Floating point numbers are inexact: 0.1 + 0.2 is 0.30000000000000004, 1.005 * 100 is 100.49999999999999. Never use them for money.
   Every amount is an integer number of grosze: 19.99 PLN is 1999. Sums, differences and divisions of integers are exact.
   toGrosze(value) is the single gate: it accepts only safe integers (Number.isSafeInteger), so 12.5, NaN and Infinity are rejected. Negative values are allowed there because a balance can be negative.
   parseAmount("12,50") does not multiply by 100. It cuts the string into the whole part and at most two digits after the separator, pads the fraction ("5" becomes "50") and assembles an integer. Anything else ("12,345", "-5", "abc") is an error.
   formatGrosze is the exact opposite and is tested by a round trip: parse, format, parse again gives the same number.

Short answer: "I store money as integer grosze because floats are inexact, and I parse user input by string parts so no float is ever involved."

2. Splitting an amount

Four split types: equal, by shares, by percentages, by exact amounts.

Largest remainder method. Every member first gets the whole part of the exact share. The grosze that are left over go, one each, to the members whose fractional remainder is largest. On a tie the member with the smaller ID wins, so the result is always the same.
Example: 100.00 PLN between three people is 33.34 + 33.33 + 33.33.
Remainders are computed with integers: whole part Math.floor(total * weight / totalWeight), remainder (total * weight) % totalWeight.
Equal split is a separate small function with the same tie rule.
Percentages are stored as whole hundredths of a percent (basis points): 33.33% is 3333, 100% is 10000. The function checks that they add up to 10000 and then reuses the split by shares. No second algorithm.
Exact amounts need no division. The function only checks that the amounts add up to the total, with both numbers in the error message, and returns them sorted by ID.
Results are always sorted by member ID and the input array is never mutated (a copy is sorted).
Validation everywhere: empty list, duplicate IDs, negative or fractional numbers are errors.

The invariant that matters most: the shares always add up to the total, no grosz is lost or created.

3. Balances
   Balance of a member = what they paid minus what they owe. Positive means "others owe me", negative means "I owe".
   Each expense adds its total to the payer and subtracts each share from the member who owes it. Because the shares add up to the total, all balances add up to zero.
   The expense is validated by reusing splitExact, so there is one place for those rules.
   A repayment is just an expense: the debtor pays, the creditor owes the whole amount. No special case in the code.
   Members are kept in a Map, not a plain object. With a plain object an ID such as **proto** silently breaks the record; IDs come from outside, so that matters.
4. Settling up
   Input: balances (sum zero). Output: a short list of transfers from -> to.
   Greedy algorithm: debtors and creditors are sorted (largest first, ties by ID). The first debtor pays the first creditor the smaller of the two amounts. Whoever reaches zero leaves the queue. Repeat.
   Every step closes at least one person, so there are at most n - 1 transfers for n people with a non-zero balance.
   Honest caveat: the strictly minimal number of transfers is an NP-hard problem (it contains the subset sum problem). Greedy is a good practical answer for a group of friends and is deterministic.
   Check: if all transfers are added to the expenses as repayments, every balance becomes zero.
5. How I know it works
   Tests are written first: red, then green, then commit.
   Example tests cover concrete cases and error messages (the tests check the message text, not only that something threw, otherwise a stub would pass).
   Property tests (fast-check) check laws on hundreds of random inputs: shares add up to the total; no share is more than 1 grosz away from the exact proportion; the result does not depend on the input order; balances add up to zero; transfers bring everybody to zero; no member both sends and receives; at most n - 1 transfers.
   When a property fails, fast-check shrinks the input to a minimal counterexample.
   Vitest runs the code but does not check types. tsc does. npm run check runs formatting, lint, types and tests, and CI runs the same.
6. TypeScript points to mention
   Split types are a union of string literals; switch without default makes the compiler fail (TS2366) when a new type is added and not handled.
   import type for type-only imports, enforced by a lint rule.
   strict and noUncheckedIndexedAccess: an array element may be undefined, so it is checked before use.
   ESM with NodeNext: imports end with .js.
7. Likely questions

Why not decimal.js or BigInt? Integer grosze are enough for PLN and similar currencies and keep the code simple. For huge amounts or many decimal places I would use BigInt and the same rules.

What if the number is too large? toGrosze rejects anything beyond the safe integer range.

Why largest remainder? It is fair (nobody is more than 1 grosz away from the exact share), it never loses money and it is deterministic.

Is the greedy settlement optimal? Not always, the exact problem is NP-hard. It gives at most n - 1 transfers and is predictable.

How do you convert currencies? Multiply by the rate, round half up to the nearest grosz, store the rate with the expense and never recalculate (see docs/money.md).

How do you test money code? Examples for readability, properties for the laws, and a test for every error message.

Notatki do rozmowy: logika pieniędzy (etap 2)

Notatki do tłumaczenia kodu z apps/api/src/domain/.

1. Pieniądze jako całkowite grosze
   Liczby zmiennoprzecinkowe są niedokładne: 0.1 + 0.2 daje 0.30000000000000004, a 1.005 * 100 daje 100.49999999999999. Nie używamy ich do pieniędzy.
   Każda kwota to całkowita liczba groszy: 19,99 zł to 1999. Dodawanie, odejmowanie i dzielenie liczb całkowitych jest dokładne.
   toGrosze(value) to jedyna „brama”: przyjmuje tylko bezpieczne liczby całkowite (Number.isSafeInteger), więc 12.5, NaN i Infinity są odrzucane. Wartości ujemne są dozwolone, bo saldo może być ujemne.
   parseAmount("12,50") nie mnoży przez 100. Dzieli tekst na część całkowitą i najwyżej dwie cyfry po separatorze, uzupełnia ułamek zerami ("5" to "50") i składa liczbę całkowitą. Wszystko inne ("12,345", "-5", "abc") to błąd.
   formatGrosze działa odwrotnie i jest sprawdzane testem „w obie strony”: parsowanie, formatowanie i ponowne parsowanie daje tę samą liczbę.

Krótka odpowiedź: „Pieniądze trzymam jako całkowite grosze, bo liczby zmiennoprzecinkowe są niedokładne, a tekst od użytkownika parsuję po częściach, więc nigdzie nie pojawia się float.”

2. Dzielenie kwoty

Cztery sposoby: po równo, według udziałów, według procentów, według dokładnych kwot.

Metoda największych reszt. Każdy najpierw dostaje część całkowitą dokładnego udziału. Pozostałe grosze trafiają, po jednym, do osób z największą resztą ułamkową. Przy remisie wygrywa osoba z mniejszym ID, więc wynik jest zawsze taki sam.
Przykład: 100,00 zł na trzy osoby to 33,34 + 33,33 + 33,33.
Reszty liczymy na liczbach całkowitych: część całkowita Math.floor(total * weight / totalWeight), reszta (total * weight) % totalWeight.
Podział po równo to osobna mała funkcja z tą samą regułą remisu.
Procenty zapisujemy jako całkowite setne części procenta (punkty bazowe): 33,33% to 3333, 100% to 10000. Funkcja sprawdza, czy suma wynosi 10000, i używa podziału według udziałów. Nie ma drugiego algorytmu.
Dokładne kwoty nie wymagają dzielenia. Funkcja tylko sprawdza, czy kwoty sumują się do całości (w komunikacie błędu są obie liczby) i zwraca je posortowane po ID.
Wynik jest zawsze posortowany po ID, a tablica wejściowa nigdy nie jest zmieniana (sortujemy kopię).
Walidacja wszędzie: pusta lista, powtórzone ID, liczby ujemne i ułamkowe to błędy.

Najważniejsza niezmienność: udziały zawsze sumują się do całości, żaden grosz nie ginie ani nie powstaje.

3. Salda
   Saldo osoby = ile zapłaciła minus ile jest winna. Dodatnie oznacza „inni są mi winni”, ujemne „jestem winien”.
   Każdy wydatek dodaje swoją kwotę płacącemu i odejmuje udział od każdej osoby, która go ponosi. Ponieważ udziały sumują się do kwoty, wszystkie salda sumują się do zera.
   Wydatek jest sprawdzany przez ponowne użycie splitExact, więc te reguły są w jednym miejscu.
   Zwrot długu to zwykły wydatek: dłużnik płaci, a wierzyciel ponosi całość. W kodzie nie ma specjalnego przypadku.
   Osoby trzymamy w Map, a nie w zwykłym obiekcie. W zwykłym obiekcie ID takie jak **proto** po cichu psuje zapis, a ID przychodzą z zewnątrz.
4. Rozliczenie
   Wejście: salda (suma zero). Wyjście: krótka lista przelewów od -> do.
   Algorytm zachłanny: dłużnicy i wierzyciele są sortowani (największy pierwszy, remis po ID). Pierwszy dłużnik płaci pierwszemu wierzycielowi mniejszą z dwóch kwot. Kto dojdzie do zera, wychodzi z kolejki. Powtarzamy.
   Każdy krok zamyka co najmniej jedną osobę, więc przelewów jest co najwyżej n - 1 dla n osób z niezerowym saldem.
   Uczciwe zastrzeżenie: dokładnie minimalna liczba przelewów to problem NP-trudny (zawiera problem sumy podzbioru). Algorytm zachłanny to dobra praktyczna odpowiedź dla grupy znajomych i jest deterministyczny.
   Sprawdzenie: jeśli dodamy wszystkie przelewy do wydatków jako zwroty, każde saldo staje się zerem.
5. Skąd wiem, że to działa
   Testy piszę najpierw: czerwone, potem zielone, potem commit.
   Testy przykładowe sprawdzają konkretne przypadki i teksty błędów (test sprawdza treść komunikatu, a nie tylko to, że coś rzuciło wyjątek, inaczej przeszłaby pusta atrapa).
   Testy własności (fast-check) sprawdzają prawa na setkach losowych danych: udziały sumują się do całości; żaden udział nie odbiega od dokładnej proporcji o więcej niż 1 grosz; wynik nie zależy od kolejności wejścia; salda sumują się do zera; przelewy zerują wszystkich; nikt jednocześnie nie wysyła i nie dostaje; najwyżej n - 1 przelewów.
   Gdy własność się łamie, fast-check upraszcza dane do minimalnego kontrprzykładu.
   Vitest uruchamia kod, ale nie sprawdza typów. Robi to tsc. npm run check uruchamia formatowanie, linter, typy i testy, a CI robi to samo.
6. Punkty o TypeScripcie
   Rodzaje podziału to unia literałów tekstowych; switch bez default powoduje błąd kompilacji (TS2366), gdy dodamy nowy rodzaj i go nie obsłużymy.
   import type dla importów samych typów, wymuszane regułą lintera.
   strict i noUncheckedIndexedAccess: element tablicy może być undefined, więc sprawdzamy go przed użyciem.
   ESM z NodeNext: importy kończą się na .js.
7. Prawdopodobne pytania

Dlaczego nie decimal.js albo BigInt? Całkowite grosze wystarczają dla PLN i podobnych walut i upraszczają kod. Dla ogromnych kwot lub wielu miejsc po przecinku użyłbym BigInt z tymi samymi regułami.

A jeśli liczba jest za duża? toGrosze odrzuca wszystko poza zakresem bezpiecznych liczb całkowitych.

Dlaczego metoda największych reszt? Jest sprawiedliwa (nikt nie odbiega od dokładnego udziału o więcej niż 1 grosz), nie gubi pieniędzy i jest deterministyczna.

Czy rozliczenie zachłanne jest optymalne? Nie zawsze, dokładny problem jest NP-trudny. Daje najwyżej n - 1 przelewów i jest przewidywalne.

Jak przeliczasz waluty? Mnożę przez kurs, zaokrąglam „połowa w górę” do najbliższego grosza, zapisuję kurs razem z wydatkiem i nigdy go nie przeliczam ponownie (zob. docs/money.md).

Jak testujesz kod z pieniędzmi? Przykłady dla czytelności, własności dla praw i test dla każdego komunikatu błędu.
