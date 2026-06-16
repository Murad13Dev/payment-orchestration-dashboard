export const dashboardData = {
  kpis: [
    {
      id: 'volume',
      label: 'Total Processed Volume',
      value: '$12.84M',
      change: '+14.8%',
      changeLabel: 'this month',
      trend: 'up' as const,
      icon: 'pi-dollar',
      color: 'blue',
    },
    {
      id: 'payments',
      label: 'Successful Payments',
      value: '184,920',
      change: '+8.2%',
      changeLabel: 'this month',
      trend: 'up' as const,
      icon: 'pi-check-circle',
      color: 'green',
    },
    {
      id: 'approval',
      label: 'Approval Rate',
      value: '88.9%',
      change: '+2.4%',
      changeLabel: 'improved',
      trend: 'up' as const,
      icon: 'pi-chart-line',
      color: 'purple',
    },
    {
      id: 'margin',
      label: 'Platform Margin',
      value: '$284,300',
      change: '+11.1%',
      changeLabel: 'this month',
      trend: 'up' as const,
      icon: 'pi-wallet',
      color: 'teal',
    },
    {
      id: 'payouts',
      label: 'Pending Payouts',
      value: '$742,100',
      change: '38 batches',
      changeLabel: 'awaiting settlement',
      trend: 'warning' as const,
      icon: 'pi-clock',
      color: 'orange',
    },
  ],

  volumeChart: {
    labels: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
    tpv:    [7.8, 8.4, 8.1, 9.3, 9.0, 10.1, 9.7, 10.8, 10.4, 11.7, 11.3, 12.84],
    cost:   [2.1, 2.3, 2.2, 2.6, 2.5,  2.8, 2.7,  3.0,  2.9,  3.3,  3.1,  3.60],
    margin: [0.140, 0.152, 0.148, 0.176, 0.168, 0.205, 0.196, 0.224, 0.218, 0.251, 0.243, 0.284],
  },

  healthDonut: [
    { label: 'Success',  value: 88.9, color: '#22c55e' },
    { label: 'Failed',   value: 8.3,  color: '#ef4444' },
    { label: 'Refunded', value: 2.1,  color: '#f59e0b' },
    { label: 'Disputed', value: 0.7,  color: '#8b5cf6' },
  ],

  topMerchants: [
    { name: 'NorthCart',    volume: '$840K', risk: 'Low'    },
    { name: 'EduFlow',      volume: '$620K', risk: 'Low'    },
    { name: 'QuickTickets', volume: '$410K', risk: 'Medium' },
    { name: 'FoodRunner',   volume: '$305K', risk: 'High'   },
  ],

  providerHealth: [
    { name: 'Stripe',       rate: '96.4%', status: 'Active'   },
    { name: 'Adyen',        rate: '95.7%', status: 'Active'   },
    { name: 'Checkout.com', rate: '93.8%', status: 'Degraded' },
    { name: 'PayPal',       rate: '91.2%', status: 'Active'   },
  ],

  opsQueue: {
    total: 38,
    items: [
      { label: 'Pending merchant approvals', count: 12, max: 20, color: '#3b82f6' },
      { label: 'Risk reviews',               count: 10, max: 20, color: '#ef4444' },
      { label: 'Failed webhooks',            count: 9,  max: 20, color: '#f59e0b' },
      { label: 'Refund requests',            count: 7,  max: 20, color: '#8b5cf6' },
    ],
  },
}
