# CoDriver Builder V2 · Windows

Samodzielna aplikacja okienkowa dla Windows. Panel nagrywania otwiera się w oknie programu, bez paska adresu ani karty przeglądarki.

## Uruchamianie

- Dwukrotnie kliknij `Uruchom aplikację.bat`. Przy pierwszym uruchomieniu plik buduje aplikację WPF z osadzonym WebView2, a następnie otwiera okno `CoDriverBuilder.exe`.
- Wymagane są .NET 10 Desktop Runtime, Node.js, FFmpeg i WebView2 Runtime. Te składniki muszą być dostępne w systemie; Node.js i FFmpeg są wyszukiwane przez `PATH`.
- Po otwarciu okna wybierz **Nagraj** przy komendzie. Aplikacja używa mikrofonu dopiero podczas nagrywania.

## Nagrywanie i eksport

1. Odsłuchaj oryginalny sampel, nagraj własną wersję i sprawdź podgląd.
2. Wybierz **Przytnij ciszę**, by zaznaczyć początek i koniec wypowiedzi. Suwakami możesz dopasować zakres ręcznie.
3. Zapisz OGG. Warianty nazw różniące się tylko początkowym lub końcowym podkreśleniem są jedną grupą: jedna wypowiedź trafi do wszystkich odpowiadających jej nazw plików.
4. Nagraj 214 wymaganych grup z konfiguracji Maciek Handwerker V2. Dodatkowe pliki można nagrywać opcjonalnie.
5. Wybierz **Utwórz paczkę pilota ZIP**, a potem rozpakuj w grze foldery `Audio` i `Plugins`.

Przycięty dźwięk jest konwertowany do mono OGG/Vorbis 44,1 kHz. Aplikacja zachowuje robocze nagrania w `recordings` i tworzy paczkę w `export/Wlasny_Pilot_V2.zip`. Oryginalny folder V2 nie jest podmieniany.

## Projekt techniczny

`Desktop` zawiera natywny host WPF. Okno programu wyświetla lokalny panel audio i uruchamia jego lokalny silnik Node.js, który udostępnia próbki, obsługuje nagrania i buduje paczkę ZIP. Nic nie jest publikowane do sieci.
