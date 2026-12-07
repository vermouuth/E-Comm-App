import { createBrowserRouter } from 'react-router'
import Home from './routes/Home'
import Layout from './routes/Layout'
import Login from './routes/Login'
import NotFound from './routes/NotFound'

export const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/login', element: <Login /> },
      { path: '*', element: <NotFound /> },
    ],
  },
])
