declare module '*.css' {
  /** The stylesheet's text, bundled so the built file carries its own styles. */
  const text: string;
  export default text;
}
