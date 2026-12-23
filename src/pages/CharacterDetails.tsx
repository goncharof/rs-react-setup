import { useLocation, useNavigate, useParams } from 'react-router';
import { CharacterInfo } from '../components/CharacterInfo';
import { isPositiveInteger } from '../routing/catalogUrl';

export function CharacterDetails() {
  const { id = '' } = useParams();
  const { search } = useLocation();
  const navigate = useNavigate();

  function handleClose() {
    void navigate({ pathname: '/', search });
  }

  return (
    <aside className="details" aria-label="Character details">
      <button type="button" className="button details__close" onClick={handleClose}>
        Close
      </button>
      {isPositiveInteger(id) ? <CharacterInfo id={id} /> : <p>Character not found.</p>}
    </aside>
  );
}
