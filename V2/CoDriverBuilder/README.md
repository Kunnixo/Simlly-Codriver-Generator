# CoDriver Builder V2 · Windows

Aplikacja okienkowa dla systemu Windows. Panel nagrywania jest wyświetlany bezpośrednio w oknie programu.

## Uruchamianie

1. Uruchom plik `Uruchom aplikację.bat`. Przy pierwszym uruchomieniu skrypt buduje aplikację WPF z osadzonym WebView2, a następnie uruchamia `CoDriverBuilder.exe`.
2. Wymagane są składniki .NET 10 Desktop Runtime, Node.js, FFmpeg i WebView2 Runtime. Node.js oraz FFmpeg są wyszukiwane w zmiennej środowiskowej `PATH`.
3. Aby rozpocząć nagrywanie, wybierz przy komendzie przycisk **Rozpocznij nagrywanie**. Mikrofon jest używany wyłącznie w trakcie nagrywania.

## Nagrywanie i eksport

1. Odsłuchaj oryginalną próbkę, nagraj własną wersję i sprawdź podgląd.
2. Wybierz **Usuń ciszę automatycznie**, aby wskazać początek i koniec wypowiedzi. Zakres można skorygować ręcznie za pomocą suwaków.
3. Zapisz nagranie w formacie OGG. Warianty nazw różniące się wyłącznie początkowym lub końcowym podkreśleniem są traktowane jako jedna grupa. Jedno nagranie zostanie przypisane do wszystkich odpowiadających mu nazw plików.
4. Nagraj 214 wymaganych grup określonych w konfiguracji Maciek Handwerker V2. Pozostałe pliki można nagrać opcjonalnie.
5. Wybierz **Utwórz paczkę pilota w formacie ZIP**, a następnie rozpakuj foldery `Audio` i `Plugins` w katalogu gry.

Przycięte nagranie jest konwertowane do formatu mono OGG/Vorbis 44,1 kHz. Aplikacja przechowuje nagrania robocze w folderze `recordings` i zapisuje paczkę w `export/Wlasny_Pilot_V2.zip`. Oryginalny folder V2 pozostaje bez zmian.

## Informacje techniczne

Folder `Desktop` zawiera natywny host WPF. Aplikacja wyświetla lokalny panel audio i uruchamia lokalny serwer Node.js, który udostępnia próbki, obsługuje nagrania oraz tworzy archiwum ZIP. Dane nie są publikowane w sieci.
