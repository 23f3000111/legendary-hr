import type { LeaveRequest, Person } from '../domain/types'

/** A person with every field filled, for tests to override. */
export function person(overrides: Partial<Person> = {}): Person {
  return {
    id: 'p1',
    username: 'p1',
    name: 'Test Person',
    initials: 'TP',
    role: 'promoter',
    title: 'Store Promoter',
    department: 'Stores',
    email: 'p1@legendary.com.my',
    phone: '',
    town: 'Kuala Lumpur',
    state: 'KUL',
    pattern: 'roster',
    restDay: 2,
    clocks: true,
    payroll: true,
    employee: true,
    status: 'active',
    joinedOn: '2023-01-02',
    probationEndsOn: '2023-04-02',
    confirmedOn: '2023-04-02',
    dateOfBirth: '1996-05-05',
    icLast4: '1234',
    marital: 'single',
    spouseWorking: false,
    children: 0,
    bankName: 'Maybank',
    bankLast4: '1234',
    epfNo: '',
    socsoNo: '',
    taxNo: '',
    emergencyName: '',
    emergencyRelation: '',
    emergencyPhone: '',
    accent: 'emerald',
    ...overrides,
  }
}

let n = 0
export function leave(overrides: Partial<LeaveRequest> = {}): LeaveRequest {
  n += 1
  return {
    id: `L${n}`,
    personId: 'p1',
    type: 'annual',
    from: '2026-06-01',
    to: '2026-06-01',
    days: 1,
    reason: '',
    status: 'approved',
    appliedAt: '2026-05-01T09:00:00+08:00',
    ...overrides,
  }
}
