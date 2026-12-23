export function AboutPage() {
  return (
    <section className="page">
      <h2>About</h2>
      <p>
        Character Catalog is a single-page application with client-side routing: a paginated list,
        search, a details view, and this page. The data comes from the{' '}
        <a href="https://rickandmortyapi.com/">Rick and Morty API</a>.
      </p>
      <p>
        Author: <a href="https://github.com/goncharof">goncharof</a>
      </p>
      <p>
        Built as Task 2 (Routing) of the{' '}
        <a href="https://rs.school/courses/reactjs">RS School React course</a>.
      </p>
    </section>
  );
}
