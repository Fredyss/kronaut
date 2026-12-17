import { type QueryKey, useMutation, useQueryClient } from '@tanstack/react-query';
import type { WriteKey } from './write-key.ts';

interface NamedCreate<T> {
  readonly queryKey: QueryKey;
  readonly key: WriteKey;
  create(name: string, key: WriteKey): Promise<T>;
  created(item: T): void;
}

export function useNamedCreate<T>({ queryKey, key, create, created }: NamedCreate<T>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => create(name, key),
    onSuccess: (item) => {
      key.done();
      created(item);
    },
    onError: (error) => key.failed(error),
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });
}
