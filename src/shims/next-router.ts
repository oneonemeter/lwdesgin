export function useRouter() {
  return { push: () => {}, replace: () => {}, query: {}, pathname: "/", asPath: "/" };
}
export function withRouter<T>(Component: T): T {
  return Component;
}
export default { useRouter, withRouter };
