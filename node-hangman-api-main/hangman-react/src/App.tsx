import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import './App.css';

type Locale = 'en-GB' | 'fr-FR';
// Etat global de la partie.
type GameStatus = 'playing' | 'won' | 'lost';

type ApiResponse = {
  word?: string;
  error?: string;
};

type ApiConnection = {
  baseUrl: string;
  label: string;
  timeoutMs: number;
};

const MAX_MISTAKES = 7;
const ENGLISH_LETTERS = 'abcdefghijklmnopqrstuvwxyz'.split('');
const sanitizeApiUrl = (url: string): string => url.replace(/\/+$/, '');

const REMOTE_API_URL = sanitizeApiUrl(import.meta.env.VITE_API_URL ?? 'https://hangman.alexischarp.fr/');
const LOCAL_API_URL = sanitizeApiUrl(import.meta.env.VITE_LOCAL_API_URL ?? 'http://localhost:3333');
const API_CONNECTIONS: ApiConnection[] = [
  {
    baseUrl: REMOTE_API_URL,
    label: 'API distante',
    timeoutMs: 2500,
  },
  {
    baseUrl: LOCAL_API_URL,
    label: 'API locale',
    timeoutMs: 4000,
  },
].filter(
  (connection, index, connections) =>
    connections.findIndex((candidate) => candidate.baseUrl === connection.baseUrl) === index,
);

// Lettre en minuscule et retire les accents (ex: e/é -> e).
const normalizeLetter = (letter: string): string => 
  letter
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

// Accepte uniquement les lettres a-z
const isGuessableCharacter = (character: string): boolean => {
  const normalized = normalizeLetter(character);
  return /^[a-z]$/.test(normalized);
};

// Extrait les lettres uniques du mot à deviner.
const getTargetLetters = (word: string): string[] => {
  const letters: string[] = [];
  
  for (const character of word) {
    if (!isGuessableCharacter(character)) {
      continue;
    }

    const normalized = normalizeLetter(character);
    if (!letters.includes(normalized)) {
      letters.push(normalized);
    }
  }

  return letters;
};

// Construit l'affichage du mot: lettre trouvée en MAJ, sinon "_".
const getMaskedWord = (word: string, guessedLetters: string[]): string =>
  word
    .split('')
    .map((character) => {
      if (!isGuessableCharacter(character)) {
        return character;
      }

      return guessedLetters.includes(normalizeLetter(character)) ? character.toUpperCase() : '_';
    })
    .join(' ');

const fetchWordFromApi = async (
  selectedLocale: Locale,
  connection: ApiConnection,
): Promise<string> => {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), connection.timeoutMs);

  try {
    const body = new URLSearchParams();
    body.set('locale', selectedLocale);

    const response = await fetch(`${connection.baseUrl}/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
      },
      body,
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = (await response.json()) as ApiResponse;

    if (data.error || !data.word) {
      throw new Error(data.error ?? 'Missing word in API response');
    }

    const nextWord = data.word.trim();

    if (!nextWord) {
      throw new Error('Received an empty word');
    }

    return nextWord;
  } finally {
    window.clearTimeout(timeoutId);
  }
};

function App() {
  const [locale, setLocale] = useState<Locale>('en-GB');
  const [word, setWord] = useState('');
  const [guessedLetters, setGuessedLetters] = useState<string[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [currentInput, setCurrentInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState('');
  const [apiNotice, setApiNotice] = useState('Connecte a l\'API distante.');

  const targetLetters = getTargetLetters(word);
  const solvedWord =
    targetLetters.length > 0 && targetLetters.every((letter) => guessedLetters.includes(letter));

  // Détermine l'état de la partie (en cours gagné ou perdu)
  const gameStatus: GameStatus = solvedWord
    ? 'won'
    : mistakes >= MAX_MISTAKES
      ? 'lost'
      : 'playing';

  const maskedWord = getMaskedWord(word, guessedLetters);
  const wrongLetters = guessedLetters.filter((letter) => !targetLetters.includes(letter));

  // Traite d'une tentative de lettre et met à jour les erreurs si lettre fausse.
  const submitGuess = (rawLetter: string) => {
    if (!word || gameStatus !== 'playing') {
      return;
    }

    const normalized = normalizeLetter(rawLetter).replace(/[^a-z]/g, '').slice(0, 1);

    if (!normalized || guessedLetters.includes(normalized)) {
      return;
    }

    setGuessedLetters((previous) => [...previous, normalized]);

    if (!targetLetters.includes(normalized)) {
      setMistakes((previous) => previous + 1);
    }
  };

  // Demande un nouveau mot pour la langue choisie.
  const fetchWord = async (selectedLocale: Locale) => {
    setIsLoading(true);
    setApiError('');
    setApiNotice('');

    try {
      let nextWord = '';
      let successfulConnection: ApiConnection | null = null;

      for (const connection of API_CONNECTIONS) {
        try {
          nextWord = await fetchWordFromApi(selectedLocale, connection);
          successfulConnection = connection;
          break;
        } catch {
          continue;
        }
      }

      if (!successfulConnection || !nextWord) {
        throw new Error('No API connection available');
      }

      setWord(nextWord);
      setGuessedLetters([]);
      setMistakes(0);
      setCurrentInput('');
      setApiNotice(
        successfulConnection.baseUrl === REMOTE_API_URL
          ? `Connecte a l'API distante (${successfulConnection.baseUrl}).`
          : `API distante indisponible. Bascule automatique sur l'API locale (${successfulConnection.baseUrl}).`,
      );
    } catch {
      setWord('');
      setApiError(
        `Impossible de charger un mot. Verifie l'API distante (${REMOTE_API_URL}) ou lance l'API locale sur ${LOCAL_API_URL}.`,
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submitGuess(currentInput);
    setCurrentInput('');
  };

  const handleLocaleChange = (nextLocale: Locale) => {
    setLocale(nextLocale);
  };

  // Recharge automatique d'un mot quand la langue change.
  useEffect(() => {
    void fetchWord(locale);
  }, [locale]);

  return (
    <main className="app-shell">
      <section className="game-panel">
        <header className="game-header">
          <h1>Hangman Studio</h1>
          <p className="subtitle">Trouve le mot avant que la corde ne soit complète.</p>
        </header>

        <div className="controls-row">
          <label htmlFor="locale">Langue</label>
          <select
            id="locale"
            value={locale}
            onChange={(event) => handleLocaleChange(event.target.value as Locale)}
            disabled={isLoading}
          >
            <option value="en-GB">English (en-GB)</option>
            <option value="fr-FR">Francais (fr-FR)</option>
          </select>

          <button type="button" onClick={() => void fetchWord(locale)} disabled={isLoading}>
            {isLoading ? 'Chargement...' : 'Nouveau mot'}
          </button>
        </div>
        {/* Petit bonhome pendu */}
        <div className="board-wrap" aria-live="polite"> 
          <div className="hangman-figure" data-errors={mistakes}>
            <span className="base" />
            <span className="pole" />
            <span className="beam" />
            <span className={`rope ${mistakes >= 1 ? 'visible' : ''}`} />
            <span className={`head ${mistakes >= 2 ? 'visible' : ''}`} />
            <span className={`body ${mistakes >= 3 ? 'visible' : ''}`} />
            <span className={`arm-left ${mistakes >= 4 ? 'visible' : ''}`} />
            <span className={`arm-right ${mistakes >= 5 ? 'visible' : ''}`} />
            <span className={`leg-left ${mistakes >= 6 ? 'visible' : ''}`} />
            <span className={`leg-right ${mistakes >= 7 ? 'visible' : ''}`} />
          </div>

          <div className="word-box">
            <p className="word-label">Mot à deviner</p>
            <p className="masked-word">{word ? maskedWord : '...'}</p>
            <p className="mistake-counter">
              Erreurs: <strong>{mistakes}</strong> / {MAX_MISTAKES}
            </p>
          </div>
        </div>

        {apiError && <p className="status error">{apiError}</p>}
  {!apiError && apiNotice && <p className="status info">{apiNotice}</p>}

        {!apiError && gameStatus === 'won' && <p className="status success">Bravo, tu as gagné.</p>}
        {!apiError && gameStatus === 'lost' && (
          <p className="status danger">Perdu. Le mot était: {word.toUpperCase()}</p>
        )}

        <form className="guess-form" onSubmit={handleInputSubmit}>
          <label htmlFor="letter-input">Entrer une lettre</label>
          <input
            id="letter-input"
            value={currentInput}
            onChange={(event) => setCurrentInput(event.target.value.slice(0, 1))}
            maxLength={1}
            placeholder="A"
            autoComplete="off"
            disabled={isLoading || gameStatus !== 'playing' || Boolean(apiError)}
          />
          <button type="submit" disabled={isLoading || gameStatus !== 'playing' || Boolean(apiError)}>
            Valider
          </button>
        </form>

        <div className="keyboard" aria-label="Clavier de lettres">
          {ENGLISH_LETTERS.map((letter) => {
            const alreadyTried = guessedLetters.includes(letter);
            const isCorrect = targetLetters.includes(letter);

            return (
              <button
                key={letter}
                type="button"
                disabled={alreadyTried || isLoading || gameStatus !== 'playing' || Boolean(apiError)}
                onClick={() => submitGuess(letter)}
                className={alreadyTried ? (isCorrect ? 'correct' : 'wrong') : ''}
              >
                {letter.toUpperCase()}
              </button>
            );
          })}
        </div>
        
        <p className="wrong-letters">
          Lettres ratées: {wrongLetters.length > 0 ? wrongLetters.join(', ').toUpperCase() : 'aucune'}
        </p>
      </section>
    </main>
  );
}

export default App;


// cd "/Volumes/disque2T/TP de Reac/TP-fin/node-hangman-api-main/node-hangman-api-main"
// npm run dev