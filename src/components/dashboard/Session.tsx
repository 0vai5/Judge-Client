import { useParams } from "react-router-dom";

const Session = () => {
  const { id } = useParams<{ id: string }>();

  return (
    <div>Session: ${id}</div>
  )
}

export default Session