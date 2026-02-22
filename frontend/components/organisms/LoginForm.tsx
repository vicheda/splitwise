import { useState } from "react";
import { Button } from "@/components/atoms/button";
import { FormField } from "@/components/molecules/form-field";
import { useLazyQuery, useMutation } from "@apollo/client/react";
import { GET_USER_BY_USERNAME } from "@/graphql/queries/user";
import { CREATE_USER } from "@/graphql/mutations/user";

type LoginQuery = {
  userByUsername: {
    userId: string;
    name: string;
  } | null;
};

type CreateUserMutation = {
  createUser: {
    userId: string;
    name: string;
  };
};

type LoginFormProps = {
  onSuccess: (user: { id: string; username: string }) => void;
};

export function LoginForm({ onSuccess }: LoginFormProps) {
  const [username, setUsername] = useState("");

  const [getUser] = useLazyQuery<LoginQuery>(GET_USER_BY_USERNAME);

  const [createUser] =
    useMutation<CreateUserMutation>(CREATE_USER);

  const handleLogin = async () => {
    if (!username.trim()) return;

    const { data } = await getUser({
      variables: { username },
    });

    let user = data?.userByUsername;

    if (!user) {
      const { data: createData } = await createUser({
        variables: { username },
      });

      user = createData?.createUser ?? null;
    }

    if (!user) {
      alert("Login failed");
      return;
    }

    const normalizedUser = {
      id: user.userId,
      username: user.name,
    };

    localStorage.setItem("user", JSON.stringify(normalizedUser));

    onSuccess(normalizedUser);
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Login</h1>

      <FormField
        label="Username"
        value={username}
        onChange={setUsername}
        placeholder="Enter username"
        id="username"
        required
      />

      <Button onClick={handleLogin}>
        Login
      </Button>
    </div>
  );
}