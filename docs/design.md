# Projekt rozszerzenia Progress Tracker

Status: projekt w trakcie uzgadniania, bez implementacji.

Dokument utrwala decyzje z rozmowy projektowej. Nie jest rejestrem wykonania
tego repozytorium. Szczegóły oznaczone jako otwarte wymagają dalszego ustalenia.

## 1. Cel i granice automatyzacji

- Rozszerzenie zapewnia trwałą pamięć stanu projektu między sesjami Pi.
- Głównym odbiorcą danych jest agent AI kontynuujący i monitorujący pracę;
  raport dla użytkownika jest funkcją dodatkową, nie powodem rozbudowy danych.
- Agent główny aktualizuje rejestr na podstawie ocenionych raportów podagentów.
- Podagenci nie edytują bezpośrednio wspólnego rejestru.
- Rozszerzenie waliduje aktualizacje, zapisuje historię i generuje raporty.
- W nowej sesji agent otrzymuje niezbędny kontekst projektu; użytkownik widzi
  raport wyłącznie na żądanie.
- Polecenie użytkownika może rozpocząć pracę nad kolejną funkcjonalnością.
  Rozszerzenie nie uruchamia ani nie wznawia pracy autonomicznie.
- Zakończenie uruchomienia podagenta nie dowodzi ukończenia zadania.
- Rozszerzenie ma zastąpić skille `project-tracking` i `project-tracking-init`.
  Nie usunięto ich w ramach dotychczasowego projektowania.

## 2. Inicjalizacja i dokumentacja

- Śledzenie jest aktywowane osobno dla każdego projektu.
- Użytkownik wskazuje plik lub katalog dokumentacji należący do projektu.
- Zatwierdzony format dokumentacji wymagań to Markdown (`.md`).
- Wskazany katalog obejmuje wszystkie pliki, również w podkatalogach.
- Nieobsługiwane pliki są zgłaszane jako luka pokrycia, nie pomijane po cichu.
- Dokumentacja może opisywać wyłącznie najbliższe funkcjonalności.
- Agent rozróżnia zatwierdzone wymagania, pomysły, przykłady i otwarte pytania.
- Agent proponuje skrótowy plan, kryteria akceptacji, kolejność i zależności.
  Początkowy zakres zatwierdza użytkownik.
- W istniejącym projekcie kod i dostępne dowody podlegają ocenie; samo istnienie
  implementacji nie oznacza potwierdzonego ukończenia.
- Ponowna inicjalizacja nie nadpisuje istniejącego rejestru.

## 3. Powiązanie planu ze źródłami

- Funkcjonalność jest samodzielnym rezultatem z kryteriami akceptacji.
  Implementacja, review i testy są etapami jej realizacji.
- Plan jest skrótowy, ale każdy rekord ma trwałe ID i czytelny krótki opis.
- Funkcjonalność odsyła do pliku i fragmentu dokumentacji, preferencyjnie
  przez trwały identyfikator wymagania lub nagłówek, nie numer linii.
- Rejestr zachowuje krótkie zatwierdzone kryteria i treść wymagań potrzebną
  do oceny zmian, bez kopiowania całej dokumentacji.
- Zapisujemy identyfikację wersji źródeł. Sam hash wykrywa zmianę, ale nie
  wystarcza do ustalenia jej znaczenia.
- Przed pracą agent odczytuje właściwe wymagania i ocenia ich aktualność.
  Brakujący lub nieaktualny odsyłacz nie uprawnia do zgadywania.
- Ukończenie wszystkich znanych funkcjonalności oznacza wykonanie bieżącego
  zatwierdzonego zakresu, niekoniecznie całego produktu.

## 4. Zmiana zakresu

- Dodanie, modyfikacja lub usunięcie dokumentu wymaga oceny wpływu na plan.
  Sama edycja pliku nie zatwierdza nowego zakresu.
- Agent przygotowuje propozycję: nowe, zmieniane, anulowane i zastępowane
  zadania oraz wyniki weryfikacji wymagające ponownej oceny.
- Użytkownik zatwierdza zmiany zakresu i kryteriów akceptacji.
- Propozycja zmian nie jest drugim niezależnym backlogiem. Po zatwierdzeniu
  aktualizuje jeden rejestr i pozostaje w historii.
- Niewykonane zadanie może być zmienione lub anulowane z zachowaniem historii.
- Zmiana ukończonej funkcjonalności tworzy powiązaną pracę dostosowawczą,
  zamiast wymazywać historyczne wykonanie.
- Rezygnacja z zaimplementowanej funkcjonalności nie usuwa automatycznie kodu.
  Potrzebne usunięcie kodu jest osobnym zadaniem z oceną skutków.
- Podział i łączenie zadań zachowują powiązania i nie dublują aktywnego zakresu.
- Postęp odnosi się do bieżącego zakresu; jego rozszerzenie może zmniejszyć
  udział ukończonych zadań i powinno być jasno wyjaśnione w raporcie.

## 5. Dane i pliki

W monitorowanym projekcie:

```text
.pi/progress/state.json
```

Jeden plik jest źródłem prawdy dla rozszerzenia i raportowania. Obejmuje:

- wersję schematu i rewizję rejestru;
- cel, zakres i obowiązujące warunki ukończenia;
- źródła dokumentacji i zatwierdzony punkt odniesienia;
- funkcjonalności, błędy i blokery: ID, opis, stan i powiązania;
- kolejność, zależności, kryteria i następny krok;
- otwarte decyzje i oczekujące propozycje zmian;
- dowody, źródłowe runId oraz identyfikację sprawdzonego stanu pracy;
- historię istotnych aktualizacji z uzasadnieniem i źródłem.

Stany zatwierdzono w sekcji 11; szczegóły pól pozostają do uzgodnienia.
Zależność między funkcjonalnościami nie wymaga osobnego rekordu blokera.

Nie tworzymy równoległego `PROJECT_STATUS.md`, pełnych kopii transkryptów ani
osobnego pliku konfiguracji na MVP. Zachowanie rejestru w Git jest rekomendacją,
nie warunkiem działania. Rejestr nie może zawierać sekretów.

Kod raportowania i opcjonalny skrypt CLI znajdują się w paczce rozszerzenia,
nie w monitorowanych repozytoriach. Rekomendowany język: TypeScript/Node.js,
bez wymagania PowerShell. Integracja nie powinna wymagać edycji `AGENTS.md`
każdego monitorowanego projektu.

## 6. Ukończenie i błędy

- Domyślnie wymagane są implementacja, pozytywne niezależne review i wykonane
  testy odpowiednie do kryteriów, dotyczące aktualnej wersji zmian.
- Obowiązujące instrukcje projektu z `AGENTS.md`, w tym właściwe instrukcje
  zagnieżdżone, mają pierwszeństwo przed domyślnymi regułami rozszerzenia,
  z zachowaniem instrukcji nadrzędnych i ograniczeń bezpieczeństwa.
- Agent ustala warunki i ich źródła; rozszerzenie zapisuje je i wyniki kontroli.
  Sam raport nie interpretuje instrukcji językowych.
- Niejasne lub sprzeczne warunki wymagają wyjaśnienia.
- Zmiana instrukcji wymaga oceny wpływu, nie automatycznego kasowania historii.
- Brak wymaganych dowodów oznacza niepotwierdzoną weryfikację, nie sukces.
- Niespełnienie zatwierdzonego kryterium akceptacji uzasadnia ponowne otwarcie
  funkcjonalności i zapis powiązanego błędu.
- Błąd nienaruszający zatwierdzonych kryteriów pozostaje osobnym widocznym
  rekordem i nie zmienia wcześniejszego ukończenia funkcjonalności.
- Nowe oczekiwanie poza zatwierdzonym zakresem jest propozycją zmiany wymagań.

## 7. Kontrakt raportów podagentów

Raport dostarcza:

- ID elementu, którego dotyczy praca;
- wykonane i niewykonane działania oraz ich przyczyny;
- zmienione pliki i identyfikację sprawdzonego stanu pracy;
- wykonane polecenia, wyniki i pozostałe dowody;
- wykryte błędy, blokery i pytania;
- pominięte kontrole i niezweryfikowane twierdzenia.

Raport jest materiałem do oceny, nie autoryzacją ani poleceniem zmiany statusu.
Agent główny ocenia wynik; rozszerzenie waliduje i utrwala aktualizację.
Zwykłe aktualizacje wykonania, kontroli i problemów nie wymagają każdorazowej
zgody użytkownika. Zmiana zakresu lub kryteriów jej wymaga. Powtórne zgłoszenie
tego samego błędu uzupełnia rekord zamiast dublować go.

### Zatwierdzony kierunek integracji z pi-subagents

- Agent główny zleca pracę dotyczącą konkretnego ID elementu planu.
- Po ocenie raportu przekazuje zwięzłą aktualizację: ID, wynik, dowody oraz
  proponowaną zmianę stanu. Rozszerzenie waliduje i utrwala aktualizację.
- Jeden element może mieć wiele powiązanych uruchomień: implementację,
  poprawki, review i testy. Nie dodajemy osobnej operacji trackera dla każdego
  technicznego zdarzenia delegowania.
- Dla zagnieżdżonych podagentów główny agent korzysta z raportu koordynatora
  i wskazanych dowodów. Nie wymuszamy powtórnego raportowania każdego potomka.
- Zdarzenia techniczne opisują uruchomienia, nie dowodzą ukończenia funkcji.
- Wyniki uwzględniamy w naturalnej kontynuacji agenta; tracker nie uruchamia
  dodatkowej tury modelu wyłącznie do odświeżenia statusu.
- Raport niepowiązany z planem nie tworzy automatycznie nowej funkcjonalności.
- Nie budujemy własnego silnika delegowania ani sterowania podagentami.
- Publiczne API i korelację wyników foreground, background oraz zagnieżdżonych
  uruchomień trzeba potwierdzić prototypem; sam opis integracji nie jest testem.

## 8. Raportowanie

```text
/progress-report [full|open|done|blockers]
```

Domyślny tryb: `open`.

- `full`: wszystkie funkcjonalności, błędy otwarte i zamknięte, blokery
  i otwarte decyzje; anulowane i zastąpione elementy pokazane osobno.
- `open`: niezamknięte błędy oraz wszystkie niezakończone funkcjonalności
  w kolejności planu, także rozpoczęte i zablokowane.
- `done`: wyłącznie ukończone funkcjonalności, bez błędów.
- `blockers`: otwarte blokery i wszystkie niezamknięte błędy.

Każdy element pokazuje co najmniej ID, stan i krótki opis. Odsyłacze oraz
powiązania pomagają odnaleźć szczegóły. Anulowanie nie liczy się jako ukończenie.
Otwarte błędy są raportowane niezależnie od liczby ukończonych funkcjonalności.

Komenda działa bez modelu, podagentów i zapisów do rejestru. Wykorzystuje wspólny
moduł raportowania w paczce; osobny proces nie jest potrzebny w Pi. Opcjonalny
skrypt CLI może wywoływać ten sam moduł poza Pi i szukać rejestru od bieżącego
katalogu w górę. Dokładne wykrywanie granic projektu pozostaje do ustalenia.
Brak pliku, uszkodzony JSON i nieobsługiwana wersja formatu są błędami,
nie pustym raportem. Raport pokazuje ostatni zapisany stan, nie weryfikuje kodu.

## 9. Minimalizacja dodatkowych tokenów

Wymaganie przekrojowe: ograniczać dodatkowe zużycie tokenów do minimum,
bez pomijania wymaganej oceny, weryfikacji i ochrony danych.
Użytkownik zaakceptował ten kierunek architektury; szczegóły mechanizmów
oraz ich zmierzony narzut pozostają do weryfikacji.

Przyjęty kierunek architektury:

- Odczyt/zapis JSON, walidacja, filtrowanie, sortowanie, liczniki, wykrywanie
  zmian plików i formatowanie raportów wykonuje kod, nie model.
- Komenda raportowania nie wywołuje modelu. Jej pełny wynik nie jest
  automatycznie dopisywany do kontekstu modelu.
- Nie uruchamiamy dodatkowego agenta ani modelu do obsługi trackera.
- Agent główny wykorzystuje raporty podagentów, które już otrzymuje;
  tracker nie wymusza powtarzania ich w całości.
- Do kontekstu trafia krótki stan potrzebny do decyzji, a szczegóły tylko
  dla wybranego zadania, istotnych zależności i zmienionych wymagań.
- Nie wstrzykujemy całego rejestru, historii, zamkniętych błędów, dokumentacji
  ani transkryptów na początku każdej sesji lub przy każdym wywołaniu modelu.
- Aktualizacje grupujemy w istotne etapy pracy, zamiast zapisywać każdy token,
  wywołanie narzędzia lub techniczne zdarzenie podagenta przez model.
- Powtórzone zdarzenia techniczne rozpoznaje kod. Ocena semantyczna, np. czy
  dwa opisy oznaczają ten sam błąd, pozostaje po stronie agenta głównego.
- Zmiany wykrywamy lokalnie; agent analizuje dotknięte wymagania i zadania,
  nie automatycznie całą dokumentację po każdej edycji.
- Nie budzimy modelu wyłącznie po to, aby odświeżyć status lub odebrać licznik.
- Schemat narzędzi i odpowiedzi są zwarte; nie powielają zawartości rejestru.
- Po kompakcji lub zmianie sesji odtwarzamy potrzebny kontekst z rejestru,
  nie polegamy wyłącznie na pamięci rozmowy.

Nie deklarujemy zerowego narzutu całego trackera: dostarczenie kontekstu,
ocena raportów i wywołania narzędzia aktualizacji zużywają tokeny. W prototypie
należy zmierzyć osobno narzut kontekstu, schematów narzędzi, aktualizacji
oraz ewentualnych dodatkowych tur, nie mieszać go z kosztem właściwej pracy.
Dokładny mechanizm dostarczania kontekstu i budżet wymagają prototypu.

### Zatwierdzone zasady optymalizacji interfejsu

Użytkownik zaakceptował poniższy kierunek. Skuteczność i szczegóły techniczne
nadal wymagają prototypu oraz pomiarów.

- Kontekst projektu i narzędzie zapisu trackera są przeznaczone dla agenta
  głównego, nie dla każdego podagenta. Potomkowie dostają ID i potrzebny brief
  zadania, bez całego rejestru i instrukcji obsługi trackera. Rozpoznawanie
  sesji potomnych należy potwierdzić prototypem, bez zmieniania globalnej
  konfiguracji pi-subagents w ramach samego projektu rozszerzenia.
- Skrót stanu dostarczamy przy wejściu w sesję lub odtwarzaniu kontekstu,
  a później przekazujemy jedynie potrzebne zmiany. Nie dopisujemy tego samego
  skrótu przy każdym promptcie. Rewizja i wykrywanie zmian nadal chronią przed
  pracą na nieaktualnych danych, także po zmianach z innej sesji.
- Jeden odczyt wybranego zadania zwraca kryteria, odsyłacze, istotne zależności
  i podsumowania aktualnych dowodów, zamiast wymagać osobnej tury dla każdego
  z tych elementów. Nie oznacza to automatycznego odczytu całej dokumentacji.
- Aktualizacja przesyła tylko delta-pakiet. Tam, gdzie runtime potrafi
  jednoznacznie ustalić pochodzenie lub odczytać strukturalny wynik polecenia,
  kod zapisuje dane bez ponownego dyktowania ich przez model. Agent nadal
  ocenia znaczenie i kompletność wyniku; brak metadanych nie oznacza sukcesu.
- Potwierdzenie aktualizacji zawiera tylko rewizję i zmienione ID, bez pełnego
  rejestru i powtórzenia wysłanych opisów.
- Stałe instrukcje są krótkie. Nie przebudowujemy dynamicznie całego promptu
  systemowego w celu zmiany licznika postępu i nie przełączamy narzędzi przy
  każdej operacji. Dokumentacja Pi wskazuje, że takie zmiany mogą unieważniać
  cache zależnie od modelu i transportu.
- Jedno narzędzie z operacjami odczytu i aktualizacji jest propozycją, nie
  gwarancją najmniejszego schematu. Porównujemy faktyczną wielkość deklaracji;
  nie dokładamy loadera ani rozbudowanego języka operacji bez zmierzonej korzyści.
- Nie pomijamy zapisów potrzebnych do bezpiecznej kontynuacji. Odkładanie
  wszystkich aktualizacji do końca sesji oszczędza wywołania, ale grozi utratą
  wiedzy o postępie po przerwaniu i nie jest przyjętą optymalizacją.

Pomiar powinien rozróżniać tokeny wejściowe niebuforowane i buforowane, tokeny
wyjściowe oraz dodatkowe wywołania modelu. Cache może zmniejszać koszt, ale nie
usuwa danych z kontekstu. Bez pomiarów nie deklarujemy procentowej oszczędności.

## 10. Bezpieczeństwo i niezawodność

- Ścieżki źródeł są względne wobec projektu; dowiązania nie rozszerzają
  niejawnie dostępu na pliki zewnętrzne.
- Rejestr jest zapisywany atomowo i chroniony przed konfliktem dwóch sesji.
  Szczegółowy protokół współbieżności pozostaje otwarty.
- Uszkodzone dane nie są automatycznie resetowane.
- Przed aktualizacją trzeba sprawdzić aktualną rewizję rejestru.
- Powtórzone i spóźnione raporty nie nadpisują nowszych ustaleń ani nie
  zwiększają ponownie postępu.
- Stan „w realizacji” po przerwaniu sesji wymaga uzgodnienia z rzeczywistością,
  nie automatycznego uznania za aktywny, ukończony lub nieudany.
- Zmiana sprawdzanego kodu może unieważnić wcześniejsze dowody; dokładne
  rozpoznawanie wersji musi uwzględniać niezacommitowane zmiany.
- Tymczasowe artefakty pi-subagents nie są trwałym archiwum dowodów.
  Trzeba ustalić minimalną trwałą reprezentację wymaganych wyników.

## 11. Zatwierdzony model stanów

Użytkownik zaakceptował poniższy podział i opisane zasady. Szczegóły schematu
oraz pełna tabela dopuszczalnych przejść wymagają dalszego dopracowania.

Funkcjonalność:

| Stan | Znaczenie |
| --- | --- |
| `planned` | Nierozpoczęta praca w zatwierdzonym zakresie. |
| `in_progress` | Rozpoczęta realizacja, niekoniecznie aktywne uruchomienie agenta. |
| `verification` | Zgłoszona implementacja oczekuje na wymagane sprawdzenia. |
| `changes_required` | Weryfikacja wykazała potrzebę poprawek. |
| `done` | Spełniono obowiązujące kryteria i wymagane sprawdzenia. |
| `cancelled` | Wycofano pracę z aktywnego zakresu, zachowując historię. |

Typowy przebieg: `planned -> in_progress -> verification -> done`.
Wykryte problemy: `verification -> changes_required -> in_progress`.
Ponowne otwarcie `done` wymaga powodu wynikającego z niespełnienia kryteriów
lub nieważności wymaganej weryfikacji, nie samego istnienia dowolnego błędu.

Błąd: `open -> in_progress -> verification -> closed`, z możliwością powrotu
do pracy po nieudanej weryfikacji i ponownego otwarcia po potwierdzonym nawrocie.
Zamknięcie zapisuje powód, np. naprawiony, duplikat lub niepotwierdzony.
Tylko potwierdzona naprawa jest raportowana jako naprawa; inne powody zamknięcia
nie udają wykonania pracy. Kryteria naprawy i sprawdzenia muszą być spełnione,
jeżeli powodem zamknięcia jest naprawa.

Bloker: `open` lub `closed`, z opisem przeszkody, dotkniętymi elementami
oraz warunkiem i powodem zamknięcia.

Blokada jest niezależna od etapu funkcjonalności lub błędu. Raport może więc
pokazać „w realizacji — zablokowane przez B-003” bez utraty informacji o etapie.
Samo powiązanie błędu z funkcjonalnością nie oznacza zależności blokującej.
Zależności między elementami są jawne; cykle i nieistniejące ID są odrzucane.
Anulowany poprzednik nie jest automatycznie uznawany za spełnioną zależność.

Wyniki review i testów są osobnymi dowodami, nie dodatkowymi stanami głównymi.
Brak, porażka lub nieaktualność wymaganego dowodu uniemożliwia przejście do
ukończenia. Zwolnienie ze sprawdzenia wymaga podstawy w obowiązujących regułach.
Przerwanie sesji zachowuje ostatni zapisany etap i wymaga sprawdzenia aktualnej
sytuacji; nie jest automatycznym przejściem do sukcesu ani porażki.

Wycofanie funkcjonalności już wykonanej zachowuje historyczne ukończenie;
jej zastąpienie lub wyłączenie z bieżącego zakresu opisują relacje i historia
zmian zakresu. Nie zamieniamy historycznego wykonania na anulowanie.

## 12. Zatwierdzony minimalny zakres danych

Po pytaniu użytkownika o nadmiar danych uproszczono wcześniejszą propozycję.
Użytkownik zaakceptował minimalny zakres danych. Nie jest to jeszcze gotowy
schemat JSON; dokładne struktury i walidacja pozostają do dopracowania.
Każde pole musi wspierać kontynuację, wybór pracy, ocenę ukończenia lub spójność
rejestru; nie dodajemy pól wyłącznie na potrzeby wyglądu raportu.

Jeden zbiór `items` obejmuje funkcjonalności, błędy i blokery. Podstawa każdego
elementu to wyłącznie `id`, `type`, `title` i `status`.

Funkcjonalność zawiera dodatkowo:

- `sources`: odsyłacze do dokumentacji, bez powielania jej pełnej treści;
- `acceptanceCriteria`: krótkie zatwierdzone warunki odbioru, stanowiące punkt
  odniesienia do oceny wykonania i wpływu zmian wymagań.

Błąd zawiera krótki `description` wystarczający do podjęcia pracy: problem,
oczekiwane i zaobserwowane zachowanie oraz znane kroki odtworzenia lub dowody.
Nie rozbijamy tego na trzy osobne pola. Brak odtworzenia jest jawną niewiadomą,
nie powodem ukrycia problemu. `featureId` dodajemy tylko przy rzeczywistym
powiązaniu z funkcjonalnością; samo powiązanie nie tworzy blokady.

Bloker zawiera `description` opisujący przeszkodę i warunek jej usunięcia.
Nie tworzymy dodatkowego pola powtarzającego ten sam warunek.

Dane warunkowe, wyłącznie gdy mają zastosowanie:

- `dependsOn`: ID jawnych zależności blokujących;
- `evidenceIds`: odsyłacze do zapisanych wyników sprawdzeń i wykonanej pracy;
- `continuationNote`: krótka informacja, gdzie przerwano pracę i co pozostało,
  jeśli nie wynika to wystarczająco ze stanu, dokumentacji i dowodów;
- `resolution`: powód zamknięcia błędu lub blokera, z ID duplikatu, gdy dotyczy.

Kolejność funkcjonalności wynika z kolejności w `items`, bez dodatkowego pola
`order` i systemu punktowych priorytetów. Relacje zastąpienia i wycofania
z bieżącego zakresu zapisujemy w zaakceptowanych zmianach zakresu i historii,
nie powielamy ich na każdym elemencie. Raport wylicza wynikający z nich zakres.

Zależności są zapisywane tylko w jednym kierunku: element zależny wskazuje
poprzednik w `dependsOn`. Listę elementów dotkniętych blokerem wyliczamy.
Zamknięcie błędu jako duplikatu lub niepotwierdzonego nie oznacza automatycznie
spełnienia zależności wymagającej naprawy; taka zależność wymaga ponownej oceny.

Poza `items` plik zachowuje konieczne metadane, źródła, reguły, dowody,
zaakceptowany zakres, propozycje zmian, decyzje i zwięzłą historię. Ich struktury
wymagają dopracowania. Nie przechowujemy liczników, procentów, gotowych raportów
ani transkryptów. Historia przechowuje istotne zmiany i ich źródła, nie każdą
aktywność narzędziową ani pełne kopie rejestru.

Dowód musi pozwalać ocenić wynik i aktualność sprawdzenia: typ, wynik,
pochodzenie (np. runId), sprawdzony stan pracy oraz krótkie podsumowanie;
dla poleceń również polecenie, kod zakończenia i istotny fragment wyniku.
Nie kopiujemy pełnych logów. Nie ograniczamy pochodzenia dowodów do podagentów,
np. przy inicjalizacji istniejącego projektu.

Notatka kontynuacji nie zastępuje źródeł i weryfikacji. W nowej sesji agent
sprawdza aktualność rejestru i rzeczywisty stan pracy. Kontekst modelu zawiera
wyłącznie potrzebny wycinek, niezależnie od rozmiaru danych na dysku.

## 13. Propozycja odczytu źródeł i wykrywania zmian — do uzgodnienia

- Zatwierdzona granica: jeden katalog projektu oznacza jeden projekt i jeden
  rejestr `<katalog-projektu>/.pi/progress/state.json`. Nie dodajemy osobnych
  rejestrów podprojektów ani obsługi monorepo na MVP. Nie oznacza to ograniczenia
  dokumentacji wymagań do jednego pliku; nadal może to być wskazany katalog.
- Inicjalizacja ustala ten katalog i względne ścieżki źródeł dokumentacji.
  Dokładny sposób odnajdywania korzenia przy uruchomieniu z podkatalogu
  pozostaje szczegółem implementacji; nie skanujemy innych projektów.
- Przy starcie sesji kod odczytuje rejestr i sprawdza listę oraz zawartość
  wskazanych źródeł. Rozpoznaje dodane, zmienione i usunięte pliki.
- Na potrzeby kontynuacji sprawdzamy źródła także przed rozpoczęciem pracy,
  aby wykryć zmiany wykonane już po starcie sesji. Nie analizujemy całej
  dokumentacji modelem przy każdym wywołaniu narzędzia lub modelu.
- Instrukcje AGENTS.md są oceniane zgodnie z mechanizmami Pi i obowiązującym
  zakresem. Rejestr wskazuje źródła przyjętych warunków ukończenia. Szczegóły
  wykrywania zmian instrukcji i instrukcji zagnieżdżonych wymagają dopracowania.
- Bez zmian agent dostaje wyłącznie potrzebny skrót, nie powtórzenie dokumentacji.
- Po zmianie agent otrzymuje informację o dotkniętych źródłach. Ocena znaczenia
  odbywa się w naturalnym toku pracy agenta głównego, bez dodatkowego agenta
  lub tury uruchomionej wyłącznie dla trackera.
- Korekta redakcyjna bez zmiany wymagań nie tworzy nowych zadań i nie wymaga
  zatwierdzenia nowego zakresu; agent zapisuje wynik oceny i aktualizuje
  identyfikację źródeł. Kod nie zgaduje samodzielnie znaczenia zmiany.
- Zmiana zakresu lub kryteriów tworzy propozycję wymagającą akceptacji użytkownika.
  Wykrycie zmiany nie zastępuje zatwierdzonego punktu odniesienia nową treścią.
- Przed wykonaniem wybranego zadania agent ocenia wpływ nieuzgodnionych zmian
  na to zadanie, w tym wspólnych wymagań i nowych plików. Nie zakładamy, że brak
  bezpośredniego odsyłacza oznacza brak wpływu. Brakujący istotny dokument lub
  niejasny zakres wymaga wyjaśnienia przed realizacją dotkniętej pracy.
- Żaden z powyższych odczytów nie wyświetla samoczynnie raportu użytkownikowi.
  Potrzebne pytanie o zakres lub decyzję nie jest automatycznym raportem.

## 14. Zatwierdzone zasady zapisu i kontynuacji po przerwaniu

Użytkownik zaakceptował poniższe zasady; protokół techniczny i jego zachowanie
podczas awarii nadal wymagają implementacji i testów.

- Na MVP nie wspieramy równoległych sesji modyfikujących kod tego samego
  projektu. Odczyty raportu nie przejmują prowadzenia pracy.
- Zapis rejestru jest krótką transakcją, nie blokadą utrzymywaną przez całą
  sesję lub czas pracy podagenta. Techniczna blokada serializuje zapisy;
  porównanie oczekiwanej rewizji pod tą blokadą odrzuca nieaktualną aktualizację.
- Agent po konflikcie odczytuje potrzebne zmiany i ponownie ocenia aktualizację.
  Nie nadpisuje nowszej wersji ani nie ponawia starej decyzji w ciemno.
- Pakiet zmian przechodzi pełną walidację przed zapisem. Nowy plik powstaje
  tymczasowo obok rejestru i zastępuje go atomowo; prototyp musi potwierdzić
  zachowanie na wspieranych systemach. Nie deklarujemy ochrony przed każdym
  rodzajem awarii sprzętu lub systemu plików.
- Ewentualny plik tymczasowy i blokada są danymi technicznymi, nie drugim
  trwałym rejestrem ani dokumentacją postępu. Dokładny protokół i sprzątanie
  wymagają dopracowania. Nie usuwamy blokady tylko dlatego, że jest stara;
  niepewne pochodzenie lub aktywność wymaga wyjaśnienia.
- Uszkodzony JSON jest zachowany i zgłaszany. Rozszerzenie nie resetuje go
  ani nie tworzy automatycznie nowego pustego planu.
- Nowa sesja zachowuje ostatni zapisany etap. Przed kontynuacją rozpoczętej
  pracy agent sprawdza kod, notatkę kontynuacji i dostępne wyniki uruchomień.
- Podagent background może nadal działać po przerwaniu rodzica. Jeśli nie można
  wiarygodnie ustalić stanu poprzedniego uruchomienia, nie uruchamiamy jego
  kopii na podstawie samego braku wyniku. Nie zakładamy, że status API nowej
  sesji pokaże uruchomienia należące do innej sesji.
- Nie wznawiamy automatycznie workflow ani nie wykonujemy automatycznych
  commitów, resetów lub stashowania. Kontynuacja następuje na polecenie
  użytkownika, po ocenie aktualnego stanu.
- Spóźniony raport zachowuje pochodzenie. Agent ocenia jego zgodność z bieżącym
  zakresem i sprawdzonym stanem pracy, zanim użyje go do zmiany statusu.
- Blokada zapisu chroni rejestr, nie jest blokadą edycji kodu ani sandboxem.

## 15. Propozycja zakresu MVP i weryfikacji — do uzgodnienia

Pierwsza wersja powinna zamykać cały podstawowy przepływ, nie tylko raportowanie:

1. Inicjalizacja z dokumentacji i zatwierdzenie skrótowego zakresu.
2. Jeden trwały rejestr funkcjonalności, błędów, blokerów i potrzebnych dowodów.
3. Zwięzły kontekst nowej sesji oraz odczyt i zbiorcze aktualizacje przez agenta
   głównego, z oceną raportów pi-subagents.
4. Wykrywanie zmian dokumentacji i uzgadnianie zmian zakresu z użytkownikiem.
5. Komenda `/progress-report` z czterema przyjętymi trybami, bez modelu.
6. Bezpieczny zapis i kontynuacja rozpoczętej pracy bez automatycznego
   uruchamiania kopii poprzednich uruchomień.

Użytkownik wskazał Markdown (`.md`) jako format dokumentacji wymagań.
Odczytujemy go bez konwerterów PDF, dokumentów biurowych i dodatkowych usług.
Odsyłacz może wskazywać cały plik lub jego sekcję; nie wymagamy przebudowy
istniejącej dokumentacji do nowego formatu. Nieobsługiwane pliki we wskazanym
katalogu nadal muszą być jawnie zgłaszane, nie pomijane po cichu.

Planowane scenariusze weryfikacji (nie są wynikami wykonanych testów):

- inicjalizacja pustego i istniejącego projektu oraz brak nadpisania rejestru;
- pełny przebieg funkcjonalności z review, testami i rundą poprawek;
- odmowa ukończenia przy brakujących, nieudanych lub nieaktualnych dowodach;
- otwarty błąd nienaruszający kryteriów nie cofa ukończonej funkcjonalności;
- zmiany dokumentacji: dodanie, modyfikacja, usunięcie i korekta redakcyjna;
- brak zatwierdzenia nie zmienia zakresu; powtórzony raport nie dubluje zapisu;
- przerwanie sesji i nowa sesja, także przy nieznanym stanie zadania background;
- konflikt rewizji, równoczesne próby zapisu, uszkodzony JSON i przerwanie zapisu;
- korelacja wyników foreground, background i zagnieżdżonych uruchomień;
- poprawne filtry czterech raportów, bez wywołań modelu i modyfikacji rejestru;
- pomiar narzutu kontekstu, schematu narzędzi, aktualizacji i dodatkowych tur.

### Rozstrzygnięcia przy rozpoczęciu implementacji

- Zakres MVP i scenariusze z sekcji 15 przyjęto do realizacji w czterech
  etapach: rdzeń, źródła i zakres, integracja Pi, raporty i odbiór.
- Użytkownik zatwierdził, że agent główny może ocenić zmianę dokumentacji jako
  wyłącznie redakcyjną, zapisać uzasadnienie i zaktualizować identyfikację
  źródeł bez osobnej zgody. Nie uprawnia to do zmiany wymagań, zakresu ani
  kryteriów; takie zmiany wymagają zgody na konkretną propozycję.
- Implementacja nie obejmuje usuwania globalnych skilli ani zmiany globalnych
  ustawień. Załadowanie lokalnego rozszerzenia do Pi wymaga osobnej zgody.

## 16. Dalsze projektowanie i weryfikacja

Do dopracowania:

1. Pełny schemat, semantyka zależności i reguły przejść.
2. Zatwierdzenie odczytu źródeł i wykrywania zmian; odnajdywanie ustalonego
   katalogu projektu przy uruchomieniu z podkatalogu.
3. Weryfikacja przyjętej integracji z foreground, background i zagnieżdżonymi
   podagentami.
4. Zwarte narzędzia aktualizacji i dostarczanie aktualnego kontekstu.
5. Protokół współbieżności, obsługa przerwań i aktualność dowodów zgodnie
   z zatwierdzonymi zasadami.
6. Zatwierdzenie granic MVP i scenariuszy testów oraz pomiar narzutu tokenowego;
   format dokumentacji jest już ustalony: Markdown (`.md`).

Dotychczas przejrzano lokalną dokumentację Pi i pi-subagents oraz notatkę
`E:/Repositories/ai-workspace/docs/pi-subagents-setup.md`. Nie uruchamiano
prototypu, podagentów, instalacji ani testów integracyjnych. Publiczne API
należy ponownie sprawdzić względem wersji użytej do implementacji.

## 17. Doprecyzowanie techniczne etapu 1 — rdzeń

- Rdzeń to moduły TypeScript uruchamiane przez Node.js 24, bez zależności
  wykonawczych. `src/model.ts` waliduje model i stosuje delty w pamięci;
  `src/repository.ts` obsługuje jawnie wskazany katalog jednego projektu.
  `Registry.create` przyjmuje gotowy zatwierdzony punkt odniesienia, nie
  wyszukuje dokumentacji i nie zastępuje przyszłej inicjalizacji.
- Schemat `1` przechowuje cel i zakres, wersje plików źródłowych, elementy,
  dowody i historię. Odsyłacz elementu wskazuje wpis źródła i ewentualnie
  fragment; kryteria mają trwałe ID. Opis błędu obejmuje też oczekiwane
  zachowanie, czyli punkt odniesienia dla naprawy. Otwarte decyzje i oczekujące
  propozycje mogą być zapisane w skrócie; rdzeń ich nie rozstrzyga. Zwykła delta
  nie edytuje zatwierdzonych wymagań, kryteriów ani listy funkcjonalności.
  Anulowanie wymaga osobnego wskazania konkretnego ID przez zaufane wywołanie
  po autoryzacji zakresu poza rdzeniem. Ukończenia nie można zamienić w anulowanie.
- Funkcjonalność przechodzi drogę z §11; po poprawkach wraca przez
  `in_progress` i `verification`. Zamknięcie błędu jako `fixed` wymaga
  `verification`; `duplicate` (z ID innego błędu) lub `unconfirmed` może
  zakończyć obsługę bez potwierdzenia naprawy. Potwierdzony nawrót otwiera
  naprawiony błąd z uzasadnieniem. Bloker zamyka się jako `cleared` z powodem.
  Otwarcie `done` na nowo wymaga wskazania niespełnionego kryterium wraz
  z powiązanym błędem albo konkretnego dowodu użytego do ukończenia, wraz
  z przyczyną nieważności. Sama relacja `featureId` nie zmienia etapu.
- `dependsOn` jest jedynym kierunkiem zależności. Rdzeń wylicza niespełnione
  poprzedniki, również pośrednie. Spełniają je tylko `done`, potwierdzona
  naprawa i usunięty bloker; cykle i nieistniejące odsyłacze są błędami.
  Blokada nie zmienia zapisanego etapu, ale uniemożliwia nowe ukończenie,
  potwierdzenie naprawy lub zamknięcie zależnego blokera.
- Do wejścia w `verification` potrzebny jest aktualny dowód implementacji.
  Ukończenie domyślnie wymaga też pozytywnego niezależnego review i wykonanych
  testów. Dowody mają stabilne ID, typ, wynik, pochodzenie (stałe ID wykonawcy,
  opcjonalnie runId), sprawdzony stan i podsumowanie; wykonanie polecenia
  zawiera polecenie, kod wyjścia i fragment wyniku. Review nie może pochodzić
  od wykonawcy ani z przebiegu implementacji. Decyduje ostatni wynik w rundzie;
  dla testów nie można również pominąć nieudanego ostatniego wyniku danego
  polecenia na tym samym stanie. Po odrzuceniu weryfikacji lub ponownym
  otwarciu poprzednia runda nie dostarcza dowodów do nowego ukończenia.
- Zaufany wywołujący osobno przekazuje aktualne odciski SHA-256: stanu pracy
  (w tym istotnych zmian śledzonych i nieśledzonych, nie samego HEAD) oraz
  obowiązujących wymagań i instrukcji. Odcisk kryteriów elementu i odsyłaczy
  (dla błędu: opisu oczekiwanego zachowania) oblicza rdzeń. Wszystkie trzy
  wartości muszą się zgadzać dla wymaganych dowodów. Rdzeń nie skanuje projektu
  ani nie poświadcza tożsamości wykonawców czy doboru testów: wywołujący ocenia
  pochodzenie, treść, pokrycie i aktualność raportów. Tylko ten sam zaufany
  kanał może wskazać wyłączenie review lub testów na podstawie właściwego
  `AGENTS.md`, z wersją źródła i uzasadnieniem. Odczyt waliduje zapisany
  snapshot i spójność dowodów, a nie aktualny stan plików projektu.
- Rewizja zaczyna się od `0`. Jeden pakiet z ID, oczekiwaną rewizją, źródłem
  i uzasadnieniem dodaje jeden wpis historii. Pełna delta jest walidowana
  przed zapisem. Powtórzenie tej samej zwalidowanej treści (bez względu na
  kolejność kluczy obiektu) zwraca pierwotne potwierdzenie bez zapisu; ponowne
  użycie ID z inną treścią albo konflikt rewizji są błędami.
- Wyłączna blokada `state.lock` obejmuje odczyt rewizji, walidację, zapis
  tymczasowego pliku obok rejestru, `fsync`, zamknięcie uchwytu i `rename`.
  Nie kasuje się poprzedniego pliku przed podmianą. Uszkodzony rejestr ani
  nieznana wersja schematu nie są resetowane. Rejestr odrzuca dowiązania
  i junctions w `.pi/progress` oraz plik stanu z dowiązaniami. Protokół
  zakłada lokalny system plików z atomowym `rename` i brak równoczesnej
  złośliwej podmiany katalogów; nie zastępuje izolacji systemu plików ani
  nie obiecuje trwałości metadanych po utracie zasilania.
- Po konflikcie blokady nie ponawiamy starej decyzji w ciemno. Po przerwaniu
  zapisu, przed jakimkolwiek usunięciem pozostawionej blokady, operator musi
  zatrzymać i wykluczyć wszystkie inne procesy zapisujące ten rejestr oraz
  potwierdzić, że blokada nie należy do czynnego zapisu. PID i token są tylko
  wskazówką; sam wiek, brak PID albo nieczytelny plik nie wystarczają. Przy
  pewności i wyłącznym dostępie operator usuwa wyłącznie potwierdzoną blokadę,
  a potem ponownie odczytuje i ocenia `state.json`. W razie wątpliwości
  niczego nie usuwa. Rdzeń nie wykonuje odzyskiwania automatycznie i nie
  promuje pozostawionych plików tymczasowych do rejestru.
- Lokalne sprawdzenia: `npm ci --cache .npm-cache --ignore-scripts --no-audit --no-fund`,
  `npm --cache .npm-cache run typecheck`, `npm --cache .npm-cache test`.
