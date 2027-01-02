export class MediaHashError extends Error {
  constructor() {
    super('media object has other bytes than its hash names');
    this.name = 'MediaHashError';
  }
}
