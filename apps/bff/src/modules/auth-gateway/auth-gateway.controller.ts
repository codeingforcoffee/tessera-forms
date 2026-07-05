import { Body, Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/auth/public.decorator';
import { TenantContextService } from '../../common/context/tenant-context.service';
import { UserSvcClient } from '../../upstream/user-svc.client';
import { LoginDto } from './dto/login.dto';

interface LoginResult {
  accessToken: string;
  user: {
    id: string;
    email: string;
    name: string;
    tenantId: string;
    tenantSlug: string;
    roles: string[];
  };
}

@ApiTags('auth')
@Controller('auth')
export class AuthGatewayController {
  constructor(
    private readonly userSvc: UserSvcClient,
    private readonly tenantContext: TenantContextService,
  ) {}

  /**
   * BFF 不做认证决策：凭据校验、签发 token 都是身份 owner
   * （user-svc）的事，这里只做入参校验 + 透传。
   */
  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login (proxied to user-svc, the identity owner)' })
  login(@Body() dto: LoginDto): Promise<LoginResult> {
    return this.userSvc.request<LoginResult>('/login', {
      method: 'POST',
      body: dto,
      forwardAuth: false,
    });
  }

  /**
   * 这个端点不出网：BFF 本地验签后从 CLS 直接取身份，零上游调用。
   * 对比 login 你能看到 BFF 的两种基本姿势——透传 vs 本地消化。
   */
  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Current principal, resolved locally from the JWT' })
  me() {
    const principal = this.tenantContext.requiredPrincipal;
    return { ...principal, requestId: this.tenantContext.requestId };
  }
}
