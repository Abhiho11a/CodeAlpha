import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts'
export default function Analytics({ data }) {
  return (
    <>
      <div className="stats">
        {Object.entries(data)
          .slice(0, 5)
          .map(([k, v]) => (
            <section key={k}>
              <small>{k === 'inProgress' ? 'In progress' : k}</small>
              <h2>
                {v}
                {k === 'completion' ? '%' : ''}
              </h2>
            </section>
          ))}
      </div>
      {['priorities', 'workload'].map((k, i) => (
        <section key={k}>
          <h2>{i ? 'Open tasks by teammate' : 'Tasks by priority'}</h2>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={data[k]}>
              <XAxis dataKey="name" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar
                dataKey="count"
                fill={i ? '#7667dc' : '#128571'}
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </section>
      ))}
    </>
  )
}
