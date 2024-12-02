import { useEffect, useRef } from "react";

const useEffectAfterInitialRender = (effect, deps) => {
  const hasMounted = useRef(false);

  useEffect(() => {
    if (hasMounted.current) {
      effect();
    } else {
      hasMounted.current = true;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps); // Ensure the dependency list is stable
};

export default useEffectAfterInitialRender;
