import { characterUrl, fetchCharacter } from '../api/characters';
import { useResource } from '../hooks/useResource';
import { LoadingStatus } from './LoadingStatus';

interface CharacterInfoProps {
  id: string;
}

export function CharacterInfo({ id }: CharacterInfoProps) {
  const resource = useResource(characterUrl(id), fetchCharacter);

  if (resource.status === 'loading') {
    return <LoadingStatus label="Loading details…" />;
  }

  if (resource.status === 'error') {
    return (
      <p className="error" role="alert">
        {resource.message}
      </p>
    );
  }

  const character = resource.data;
  if (character === null) {
    return <p>Character not found.</p>;
  }

  const facts = [
    ['Status', character.status],
    ['Species', character.species],
    ['Gender', character.gender],
    ['Origin', character.origin],
    ['Last known location', character.location],
    ['Episodes', String(character.episodeCount)],
  ];

  return (
    <>
      <img
        className="details__image"
        src={character.image}
        alt={character.name}
        width="300"
        height="300"
      />
      <h2>{character.name}</h2>
      <dl className="details__facts">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
