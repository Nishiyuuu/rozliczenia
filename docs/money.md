# Money rules

## En

### Storage

All amounts are stored as whole numbers in groszy instead of `float` to avoid decimal calculation errors.

### Splitting

The largest remainder method is used. Example: `100.00 PLN` split between three people: `33.34 + 33.33 + 33.33 PLN.` If there is a tie, the participant with the smaller ID gets the extra grosz.

### Currency conversion

The amount is multiplied by the exchange rate and rounded to the nearest grosz using the half-up rule. The exchange rate is saved with the expense and is never recalculated.

Example: `12.34 EUR × 4.4490 = 54.90 PLN`

### Missing rate

If no exchange rate is available for a given date, the most recent rate before that date is used.

## Pl

### Przechowywanie danych

Wszystkie kwoty są przechowywane jako liczby całkowite w groszach, a nie jako `float`, aby uniknąć błędów w obliczeniach dziesiętnych.

### Podział kosztów

Wykorzystywana jest metoda największych reszt. Przykład: `100.00 PLN` podzielone między trzy osoby: `33.34 + 33.33 + 33.33 PLN`. W przypadku remisu dodatkowy grosz otrzymuje uczestnik z mniejszym ID.

### Przeliczanie walut

Kwota jest mnożona przez kurs wymiany i zaokrąglana do najbliższego grosza zgodnie z zasadą „połowa w górę”. Kurs jest zapisywany razem z wydatkiem i nie jest później przeliczany.

Przykład: `12.34 EUR × 4.4490 = 54.90 PLN`

### Brak kursu

Jeśli dla danej daty nie ma dostępnego kursu, używany jest ostatni dostępny kurs sprzed tej daty.
