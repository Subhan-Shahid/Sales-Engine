import { createContext, useContext, useEffect, useState, ReactNode } from 'react';

export interface Employee {
  id: string;
  name: string;
  employeeNumber: string;
  address: string;
  contact: string;
  salary: number;
  role: string;
  status: string;
}

interface EmployeesContextType {
  employees: Employee[];
  addEmployee: (emp: Omit<Employee, 'id' | 'role' | 'status'> & Partial<Pick<Employee,'role'|'status'>>) => void;
  deleteEmployee: (id: string) => void;
}

const EmployeesContext = createContext<EmployeesContextType>({} as EmployeesContextType);

export const EmployeesProvider = ({ children }: { children: ReactNode }) => {
  const [employees, setEmployees] = useState<Employee[]>(() => {
    const saved = localStorage.getItem('employees');
    return saved ? (JSON.parse(saved) as Employee[]) : [];
  });

  // Keep localStorage in sync
  useEffect(() => {
    localStorage.setItem('employees', JSON.stringify(employees));
  }, [employees]);

  const addEmployee = (emp: Omit<Employee, 'id' | 'role' | 'status'> & Partial<Pick<Employee,'role'|'status'>>) => {
    const newEmp: Employee = { 
      id: crypto.randomUUID(),
      role: emp.role ?? 'sales_representative',
      status: emp.status ?? 'active',
      ...emp
    } as Employee;
    setEmployees(prev => [...prev, newEmp]);
  };

  const deleteEmployee = (id: string) => {
    setEmployees(prev => prev.filter(e => e.id !== id));
  };

  return (
    <EmployeesContext.Provider value={{ employees, addEmployee, deleteEmployee }}>
      {children}
    </EmployeesContext.Provider>
  );
};

export const useEmployees = () => {
  const ctx = useContext(EmployeesContext);
  if (!ctx) throw new Error('useEmployees must be used within EmployeesProvider');
  return ctx;
};
