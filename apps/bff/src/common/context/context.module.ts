import { randomUUID } from 'node:crypto';
import { Global, Module } from '@nestjs/common';
import { ClsModule } from 'nestjs-cls';
import { TenantContextService } from './tenant-context.service';

@Global()
@Module({
  imports: [
    ClsModule.forRoot({
      global: true,
      middleware: {
        mount: true,
        generateId: true,
        idGenerator: () => randomUUID(),
      },
    }),
  ],
  providers: [TenantContextService],
  exports: [TenantContextService],
})
export class ContextModule {}
