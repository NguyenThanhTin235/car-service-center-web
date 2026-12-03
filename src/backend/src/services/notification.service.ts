import * as nodemailer from 'nodemailer';
import logger from '../loggers/logger';
import { sendSesEmail } from './aws-ses.service';
import { Notification, NotificationType } from '@prisma/client';
import prisma from '../utils/prisma';
import { emitToUser } from '../socket';
import {
  NotificationEventConfig,
  NotificationEventKey,
  renderNotificationTemplate,
  systemConfigService,
} from './system-config.service';
import { buildEmailLayout } from '../utils/appointment-email.templates';
import {
  CreateNotificationInput,
  FindByUserOptions,
  notificationRepository,
} from '../repositories/notification.repository';

export interface NotificationDto {
  id: number;
  userId: number;
  type: NotificationType;
  title: string;
  message: string;
  entityType: string | null;
  entityId: number | null;
  isRead: boolean;
  readAt: Date | null;
  createdAt: Date;
}

export interface SendInAppPayload {
  userId: number;
  type: NotificationType;
  eventKey?: NotificationEventKey;
  title: string;
  message: string;
  entityType?: string | null;
  entityId?: number | null;
  variables?: Record<string, string | number | undefined>;
}

export type RoleNotificationPayload = Omit<SendInAppPayload, 'userId'>;

export interface NotifyAndEmailParams extends SendInAppPayload {
  email?: string;
  subject?: string;
  html?: string;
}

export function toNotificationDto(record: Notification): NotificationDto {
  return {
    id: record.id,
    userId: record.user_id,
    type: record.notification_type,
    title: record.title,
    message: record.message,
    entityType: record.entity_type,
    entityId: record.entity_id,
    isRead: record.is_read,
    readAt: record.read_at,
    createdAt: record.created_at,
  };
}

function buildCustomEmailSummaryCard(
  eventKey: NotificationEventKey,
  vars: Record<string, string | number | undefined>
): string {
  const date = vars.appointmentDate ? String(vars.appointmentDate) : '';
  const time = vars.appointmentTime ? String(vars.appointmentTime) : '';
  const plate = vars.licensePlate ? String(vars.licensePlate) : '';
  const vehicleModel = vars.vehicleModel ? String(vars.vehicleModel) : '';
  const servicesList = vars.servicesSummary
    ? String(vars.servicesSummary)
        .split('||')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];
  const woCode = vars.workOrderCode ? String(vars.workOrderCode) : '';
  const total = vars.totalAmount ? String(vars.totalAmount) : '';

  if (date || time) {
    const servicesHtml =
      servicesList.length > 0
        ? `
      <p style="margin: 20px 0 10px 0; font-size: 12px; font-weight: 700; color: #334155; text-transform: uppercase; letter-spacing: 0.4px;">HẠNG MỤC DỊCH VỤ ĐĂNG KÝ:</p>
      <table width="100%" border="0" cellpadding="0" cellspacing="0" style="border: 1px solid #e2e8f0; border-radius: 10px; margin-bottom: 18px;">
        ${servicesList
          .map(
            (svc, idx) => `
          <tr>
            <td style="padding: 10px 14px; font-size: 13.5px; color: #1e293b; ${
              idx < servicesList.length - 1 ? 'border-bottom: 1px solid #f1f5f9;' : ''
            }">
              <span style="color: #0050cd; font-weight: 700; margin-right: 8px;">✓</span>${svc}
            </td>
          </tr>
        `
          )
          .join('')}
      </table>
    `
        : '';

    const tipHtml =
      eventKey === 'BOOKING_CREATED' || eventKey === 'BOOKING_CONFIRMED'
        ? `
      <div style="background-color: #eff6ff; border-left: 3px solid #0050cd; border-radius: 6px; padding: 12px 14px; margin-top: 14px; font-size: 12.5px; color: #1e3a8a; line-height: 1.55;">
        <strong>Mẹo hữu ích:</strong> Quý khách nên đến xưởng trước <strong>10 - 15 phút</strong> so với lịch hẹn để Cố vấn dịch vụ tiếp nhận xe, kiểm tra tình trạng ban đầu và tư vấn nhanh chóng nhất.
      </div>
    `
        : '';

    return `
      <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: #f8fafc; border: 1px solid #bfdbfe; border-radius: 12px; margin: 20px 0;">
        <tr>
          <td width="50%" style="padding: 16px 20px; border-right: 1px solid #dbeafe; vertical-align: top;">
            <p style="margin: 0 0 4px 0; font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase;">GIỜ &amp; NGÀY HẸN</p>
            <p style="margin: 0; font-size: 18px; font-weight: 800; color: #0050cd;">${time || '--:--'}</p>
            <p style="margin: 2px 0 0 0; font-size: 13px; color: #334155; font-weight: 600;">${date}</p>
          </td>
          <td width="50%" style="padding: 16px 20px; vertical-align: top;">
            <p style="margin: 0 0 4px 0; font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase;">THÔNG TIN PHƯƠNG TIỆN</p>
            <span style="display: inline-block; padding: 3px 10px; border: 1px solid #94a3b8; border-radius: 6px; background: #ffffff; font-family: monospace; font-size: 13px; font-weight: 700; color: #0f172a;">${plate || '---'}</span>
            ${vehicleModel ? `<p style="margin: 6px 0 0 0; font-size: 12.5px; color: #475569; font-weight: 500;">${vehicleModel}</p>` : ''}
          </td>
        </tr>
      </table>
      ${servicesHtml}
      ${tipHtml}
    `;
  }

  if (woCode || total || plate) {
    return `
      <table width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; margin: 20px 0;">
        <tr>
          <td style="padding: 16px 20px;">
            ${woCode ? `<p style="margin: 0 0 6px 0; font-size: 13px; color: #475569;">Mã lệnh / Hồ sơ: <strong style="color: #0f172a; font-family: monospace;">${woCode}</strong></p>` : ''}
            ${plate ? `<p style="margin: 0 0 6px 0; font-size: 13px; color: #475569;">Biển số xe: <strong style="color: #0f172a; font-family: monospace;">${plate}</strong></p>` : ''}
            ${total ? `<p style="margin: 0; font-size: 13px; color: #475569;">Tổng giá trị (${eventKey === 'PAYMENT_SUCCESS' ? 'Đã thanh toán' : 'Dự kiến'}): <strong style="color: #0050cd; font-size: 15px;">${total}</strong></p>` : ''}
          </td>
        </tr>
      </table>
    `;
  }

  return '';
}

function getEventBadgeStyle(eventKey: NotificationEventKey): { text: string; bg: string; color: string } {
  switch (eventKey) {
    case 'BOOKING_CREATED':
      return { text: 'ĐÃ TIẾP NHẬN', bg: '#e0f2fe', color: '#0369a1' };
    case 'BOOKING_CONFIRMED':
      return { text: 'ĐÃ XÁC NHẬN', bg: '#dcfce7', color: '#15803d' };
    case 'BOOKING_CANCELLED':
      return { text: 'ĐÃ HỦY LỊCH', bg: '#fee2e2', color: '#b91c1c' };
    case 'QUOTE_PENDING_APPROVAL':
      return { text: 'CHỜ PHÊ DUYỆT', bg: '#fef3c7', color: '#b45309' };
    case 'REPAIR_COMPLETED':
      return { text: 'HOÀN TẤT', bg: '#dcfce7', color: '#15803d' };
    case 'QC_FAILED':
      return { text: 'QC KHÔNG ĐẠT', bg: '#fee2e2', color: '#b91c1c' };
    case 'PAYMENT_SUCCESS':
      return { text: 'ĐÃ THANH TOÁN', bg: '#dcfce7', color: '#15803d' };
    case 'VEHICLE_READY_HANDOVER':
      return { text: 'SẴN SÀNG BÀN GIAO', bg: '#e0f2fe', color: '#0369a1' };
    case 'AUTH_SECURITY_ALERT':
      return { text: 'CẢNH BÁO BẢO MẬT', bg: '#fef3c7', color: '#b45309' };
    default:
      return { text: 'THÔNG BÁO', bg: '#e0f2fe', color: '#0369a1' };
  }
}

class NotificationService {
  private transporter: nodemailer.Transporter | null = null;
  private testAccount: nodemailer.TestAccount | null = null;

  constructor() {
    if (process.env.EMAIL_PROVIDER !== 'ses') {
      this.init();
    }
  }

  private async init() {
    try {
      const emailUser = process.env.GMAIL_USER || process.env.EMAIL_USER;
      const emailPass = process.env.GMAIL_APP_PASSWORD || process.env.EMAIL_PASS;
      const emailHost = process.env.EMAIL_HOST || 'smtp.gmail.com';
      const emailPort = Number(process.env.EMAIL_PORT) || 587;

      if (emailUser && emailPass) {
        // Gửi email thật qua Gmail / SMTP cấu hình trong .env
        this.transporter = nodemailer.createTransport({
          host: emailHost,
          port: emailPort,
          secure: emailPort === 465, // true cho port 465, false cho 587
          auth: {
            user: emailUser,
            pass: emailPass,
          },
        });
        console.log(`📬 Notification Service initialized with REAL SMTP (${emailUser}).`);
      } else if (process.env.NODE_ENV !== 'test') {
        // Fallback test với Ethereal Email giả lập
        this.testAccount = await nodemailer.createTestAccount();
        this.transporter = nodemailer.createTransport({
          host: 'smtp.ethereal.email',
          port: 587,
          secure: false,
          auth: {
            user: this.testAccount.user,
            pass: this.testAccount.pass,
          },
        });
        console.log('📬 Notification Service initialized with Ethereal Email (Mock).');
        console.log(`Login: ${this.testAccount.user} / Pass: ${this.testAccount.pass}`);
      }
    } catch (err) {
      console.error('Failed to initialize Notification Service:', err);
    }
  }

  async sendEmail(to: string, subject: string, html: string) {
    if (process.env.EMAIL_PROVIDER === 'ses') {
      try {
        await sendSesEmail({ to, subject, html });
      } catch (err) {
        logger.error('Error sending email via SES', { error: (err as Error).message });
      }
      return;
    }

    if (!this.transporter) {
      console.warn('Transporter not initialized yet.');
      return;
    }

    try {
      const fromEmail = process.env.GMAIL_USER || process.env.EMAIL_USER || 'noreply@carservice.com';
      const info = await this.transporter.sendMail({
        from: `"Car Service Center" <${fromEmail}>`, // sender address khớp tài khoản SMTP
        to, // list of receivers
        subject, // Subject line
        html, // html body
      });

      console.log('✉️ Email sent: %s', info.messageId);
      console.log('🔗 Preview URL: %s', nodemailer.getTestMessageUrl(info));
    } catch (err) {
      console.error('Error sending email:', err);
    }
  }

  private async createAndEmitInApp(payload: SendInAppPayload): Promise<NotificationDto> {
    const created = await notificationRepository.create({
      userId: payload.userId,
      type: payload.type,
      title: payload.title,
      message: payload.message,
      entityType: payload.entityType,
      entityId: payload.entityId,
    });

    const dto = toNotificationDto(created);
    const unreadCount = await notificationRepository.countUnread(payload.userId);

    emitToUser(payload.userId, 'notification:new', dto);
    emitToUser(payload.userId, 'notification:unread_count', { count: unreadCount });

    return dto;
  }

  private async enrichTemplateVars(
    vars?: Record<string, string | number | undefined>
  ): Promise<Record<string, string | number | undefined>> {
    const base = { ...(vars || {}) };
    if (!base.workshopHotline) {
      try {
        const workshop = await systemConfigService.getWorkshopConfig();
        base.workshopHotline = workshop.hotline || '1900 6868';
      } catch {
        base.workshopHotline = '1900 6868';
      }
    }
    return base;
  }

  async sendInApp(payload: SendInAppPayload): Promise<NotificationDto | null> {
    const policy = await this.resolveNotificationPolicy(payload.type, payload.eventKey);
    if (!policy.inAppAllowed) {
      return null;
    }

    let resolvedTitle = payload.title;
    let resolvedMessage = payload.message;
    if (policy.eventConfig?.customOverride) {
      const vars = await this.enrichTemplateVars(payload.variables);
      resolvedTitle = renderNotificationTemplate(policy.eventConfig.inAppTemplate.title, vars, false);
      resolvedMessage = renderNotificationTemplate(policy.eventConfig.inAppTemplate.body, vars, false);
    }

    return this.createAndEmitInApp({
      ...payload,
      title: resolvedTitle,
      message: resolvedMessage,
    });
  }

  async sendInAppToRoles(
    roles: string[],
    payload: RoleNotificationPayload
  ): Promise<{ count: number; userIds: number[] }> {
    if (roles.length === 0) return { count: 0, userIds: [] };

    const policy = await this.resolveNotificationPolicy(payload.type, payload.eventKey);
    const shouldEnforceEvent =
      Boolean(payload.eventKey) || policy.eventConfig?.audience === 'INTERNAL';
    if (!policy.globalInAppEnabled || (shouldEnforceEvent && !policy.inAppAllowed)) {
      return { count: 0, userIds: [] };
    }

    let resolvedTitle = payload.title;
    let resolvedMessage = payload.message;
    if (shouldEnforceEvent && policy.eventConfig?.customOverride) {
      const vars = await this.enrichTemplateVars(payload.variables);
      resolvedTitle = renderNotificationTemplate(policy.eventConfig.inAppTemplate.title, vars, false);
      resolvedMessage = renderNotificationTemplate(policy.eventConfig.inAppTemplate.body, vars, false);
    }

    const users = await prisma.user.findMany({
      where: {
        is_active: true,
        roles: {
          some: {
            role: {
              name: { in: roles },
            },
          },
        },
      },
      select: { id: true },
    });

    const userIds = Array.from(new Set(users.map((u) => u.id)));
    if (userIds.length === 0) return { count: 0, userIds: [] };

    const items: CreateNotificationInput[] = userIds.map((userId) => ({
      userId,
      type: payload.type,
      title: resolvedTitle,
      message: resolvedMessage,
      entityType: payload.entityType,
      entityId: payload.entityId,
    }));

    const result = await notificationRepository.createMany(items);

    await Promise.all(
      userIds.map(async (userId) => {
        const [latest] = (
          await notificationRepository.findByUser(userId, { page: 1, limit: 1 })
        ).items;
        const unreadCount = await notificationRepository.countUnread(userId);

        if (latest) {
          emitToUser(userId, 'notification:new', toNotificationDto(latest));
        }
        emitToUser(userId, 'notification:unread_count', { count: unreadCount });
      })
    );

    return { count: result.count, userIds };
  }

  private async resolveNotificationPolicy(
    type: NotificationType,
    eventKey?: NotificationEventKey
  ): Promise<{
    globalInAppEnabled: boolean;
    inAppAllowed: boolean;
    emailAllowed: boolean;
    eventConfig: NotificationEventConfig | null;
  }> {
    try {
      const catalogModel = (prisma as any)?.systemCatalog;
      if (!catalogModel || typeof catalogModel.findFirst !== 'function') {
        return {
          globalInAppEnabled: true,
          inAppAllowed: true,
          emailAllowed: true,
          eventConfig: null,
        };
      }
      const cfg = await systemConfigService.getNotificationConfig();
      const matched =
        (eventKey ? cfg.events.find((ev) => ev.eventKey === eventKey) : null) ||
        cfg.events.find((ev) => ev.mappedTypes.includes(String(type))) ||
        null;
      if (!matched) {
        return {
          globalInAppEnabled: cfg.channels.inAppEnabled,
          inAppAllowed: cfg.channels.inAppEnabled,
          emailAllowed: cfg.channels.emailEnabled,
          eventConfig: null,
        };
      }
      return {
        globalInAppEnabled: cfg.channels.inAppEnabled,
        inAppAllowed: cfg.channels.inAppEnabled && matched.enabled && matched.inApp,
        emailAllowed: cfg.channels.emailEnabled && matched.enabled && matched.email,
        eventConfig: matched,
      };
    } catch {
      return {
        globalInAppEnabled: true,
        inAppAllowed: true,
        emailAllowed: true,
        eventConfig: null,
      };
    }
  }

  async notifyAndEmail(params: NotifyAndEmailParams): Promise<NotificationDto | null> {
    const policy = await this.resolveNotificationPolicy(params.type, params.eventKey);
    const useCustom = Boolean(policy.eventConfig?.customOverride);
    const vars = useCustom ? await this.enrichTemplateVars(params.variables) : undefined;

    const resolvedTitle =
      useCustom && policy.eventConfig && vars
        ? renderNotificationTemplate(policy.eventConfig.inAppTemplate.title, vars, false)
        : params.title;
    const resolvedMessage =
      useCustom && policy.eventConfig && vars
        ? renderNotificationTemplate(policy.eventConfig.inAppTemplate.body, vars, false)
        : params.message;
    const resolvedSubject =
      useCustom && policy.eventConfig && vars
        ? renderNotificationTemplate(policy.eventConfig.emailTemplate.subject, vars, false)
        : params.subject;
    const resolvedHtml =
      useCustom && policy.eventConfig && vars
        ? (() => {
            const badge = getEventBadgeStyle(policy.eventConfig.eventKey);
            const summaryCard = buildCustomEmailSummaryCard(policy.eventConfig.eventKey, vars);
            return buildEmailLayout(
              resolvedSubject || policy.eventConfig.label,
              badge.text,
              badge.bg,
              badge.color,
              `<div style="font-size: 14.5px; color: #334155; line-height: 1.7;">
                ${renderNotificationTemplate(policy.eventConfig.emailTemplate.body, vars, true)
                  .split(/\n{2,}/)
                  .map(
                    (para) =>
                      `<p style="margin: 0 0 12px 0;">${para.replace(/\n/g, '<br/>')}</p>`
                  )
                  .join('')}
              </div>
              ${summaryCard}`
            );
          })()
        : params.html;

    const inAppPromise = policy.inAppAllowed
      ? this.createAndEmitInApp({
          userId: params.userId,
          type: params.type,
          title: resolvedTitle,
          message: resolvedMessage,
          entityType: params.entityType,
          entityId: params.entityId,
        })
      : Promise.resolve(null);

    const emailPromise =
      policy.emailAllowed && params.email && resolvedSubject && resolvedHtml
        ? this.sendEmail(params.email, resolvedSubject, resolvedHtml).catch((err) => {
            console.error('[NotificationService] Email delivery failed:', err);
          })
        : Promise.resolve();

    const [notification] = await Promise.all([inAppPromise, emailPromise]);
    return notification;
  }

  async getUserNotifications(userId: number, options: FindByUserOptions = {}) {
    const result = await notificationRepository.findByUser(userId, options);
    return {
      items: result.items.map(toNotificationDto),
      meta: {
        page: result.page,
        limit: result.limit,
        total: result.total,
        totalPages: result.totalPages,
      },
    };
  }

  async getByIdForUser(id: number, userId: number): Promise<NotificationDto | null> {
    const record = await notificationRepository.findByIdForUser(id, userId);
    return record ? toNotificationDto(record) : null;
  }

  async getUnreadCount(userId: number): Promise<number> {
    return notificationRepository.countUnread(userId);
  }

  async markAsRead(id: number, userId: number): Promise<NotificationDto | null> {
    const updated = await notificationRepository.markAsRead(id, userId);
    if (!updated) return null;

    const dto = toNotificationDto(updated);
    const unreadCount = await notificationRepository.countUnread(userId);

    emitToUser(userId, 'notification:read', { id: dto.id, readAt: dto.readAt });
    emitToUser(userId, 'notification:unread_count', { count: unreadCount });

    return dto;
  }

  async markAllAsRead(userId: number): Promise<{ count: number }> {
    const result = await notificationRepository.markAllAsRead(userId);

    emitToUser(userId, 'notification:read', { all: true, readAt: new Date() });
    emitToUser(userId, 'notification:unread_count', { count: 0 });

    return result;
  }

  async deleteNotification(id: number, userId: number): Promise<boolean> {
    const result = await notificationRepository.deleteById(id, userId);
    if (result.count === 0) return false;

    const unreadCount = await notificationRepository.countUnread(userId);
    emitToUser(userId, 'notification:unread_count', { count: unreadCount });

    return true;
  }
}

export const notificationService = new NotificationService();
