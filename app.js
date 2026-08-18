function calculateSalary(basicSalary, bonus) {
    const totalSalary = basicSalary + bonus;
    const tax = totalSalary * 0.10;
    const netSalary = totalSalary - tax;

    return netSalary;
}

function processEmployee(employee) {
    const salary = calculateSalary(employee.basicSalary, employee.bonus);

    return {
        name: employee.name,
        salary: salary
    };
}

const employee = {
    name: "Chethan",
    basicSalary: 100000,
    bonus: 20000
};

const result = processEmployee(employee);

console.log("Employee:", result.name);
console.log("Net Salary:", result.salary);