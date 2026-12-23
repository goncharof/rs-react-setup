import { Link } from 'react-router';
import { characterPath, toCatalogSearch } from '../routing/catalogUrl';
import type { CatalogQuery } from '../routing/catalogUrl';
import type { Character } from '../types';

interface CharacterListProps {
  characters: Character[];
  query: CatalogQuery;
  selectedId: string | undefined;
}

export function CharacterList({ characters, query, selectedId }: CharacterListProps) {
  const search = toCatalogSearch(query);

  return (
    <ul className="character-list">
      {characters.map((character) => (
        <li key={character.id}>
          <Link
            className="character-card"
            to={{ pathname: characterPath(character.id), search }}
            aria-current={String(character.id) === selectedId ? 'true' : undefined}
          >
            <img src={character.image} alt="" width="300" height="300" loading="lazy" />
            <span className="character-card__name">{character.name}</span>
            <span className="character-card__meta">
              {character.status} · {character.species}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
