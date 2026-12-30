export enum ExpenseCategory {
  FOOD = 'Food',
  TRANSPORT = 'Transport',
  SHOPPING = 'Shopping',
  ENTERTAINMENT = 'Entertainment',
  UTILITIES = 'Utilities',
  OTHER = 'Other',
}

export enum SettlementStatus {
  PENDING = 'pending',
  COMPLETED = 'completed',
}

export enum UserRole {
  USER = 'user',
  ADMIN = 'admin',
}

export enum OtpPurpose {
  EMAIL_VERIFICATION = 'email_verification',
  PASSWORD_RESET = 'password_reset',
}

export enum NotificationType {
  EXPENSE_ADDED = 'expense_added',
  SETTLEMENT_RECORDED = 'settlement_recorded',
  SETTLEMENT_REMINDER = 'settlement_reminder',
  EMAIL_VERIFIED = 'email_verified',
  SECURITY_ALERT = 'security_alert',
}

export enum NodeEnv {
  DEVELOPMENT = 'development',
  PRODUCTION = 'production',
  TEST = 'test',
}

export enum CachePrefix {
  GROUPS_LIST = 'groups:list',
  GROUP_DETAIL = 'groups:detail',
  REPORTS = 'reports',
  SESSION = 'session',
  USER = 'user',
}

export enum RabbitMqPattern {
  SEND_OTP_EMAIL = 'notification.send_otp_email',
  CREATE_NOTIFICATION = 'notification.create',
  WEEKLY_SETTLEMENT_REMINDER = 'notification.weekly_reminder',
}
