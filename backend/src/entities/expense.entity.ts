import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import { ExpenseCategory } from '../common/enums';
import { Group } from './group.entity';

@Entity('expenses')
export class Expense {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'varchar', length: 36 })
  groupId: string;

  @ManyToOne(() => Group, (group) => group.expenses, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'groupId' })
  group: Group;

  @Column({ type: 'varchar', length: 140 })
  description: string;

  @Column({ type: 'int' })
  amountCents: number;

  @Index()
  @Column({ type: 'varchar', length: 10 })
  date: string;

  @Column({ type: 'varchar', length: 32, default: ExpenseCategory.OTHER })
  category: ExpenseCategory;

  @Column({ type: 'varchar', length: 36 })
  paidBy: string;

  @Column({ type: 'simple-json' })
  participantIds: string[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
