import { authService } from './app.js';


export class AuthMiddleware {
  private async extractAccessTokenCookie(request: any) {
    
  }

  async validateAccessToken(request: any): Promise<boolean>{
    return true;
  }
  
}
