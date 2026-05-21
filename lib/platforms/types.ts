export interface PlatformClient {
  publishPost(params: {
    content: string;
    mediaUrls?: string[];
    accessToken: string;
  }): Promise<{ platformPostId: string }>;

  refreshToken?(params: {
    refreshToken: string;
  }): Promise<{ accessToken: string; refreshToken?: string; expiresAt?: Date }>;
}

export interface OAuthConfig {
  authUrl: string;
  tokenUrl: string;
  clientId: string;
  clientSecret: string;
  scopes: string[];
  callbackUrl: string;
}
