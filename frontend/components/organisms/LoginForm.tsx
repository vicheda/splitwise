import { useState } from "react";
import { Button } from "@/components/atoms/button";
import { FormField } from "@/components/molecules/form-field";
import { useLazyQuery, useMutation } from "@apollo/client/react";
import { GET_USER_BY_USERNAME } from "@/graphql/queries/user";
import { CREATE_USER } from "@/graphql/mutations/user";

type LoginQuery = {
  getUserByUsername: {
    userId: string;
    name: string;
    username: string;
  } | null;
};

type CreateUserMutation = {
  createUser: {
    userId: string;
    username: string;
  };
};

type LoginFormProps = {
  onSuccess: (user: { id: string; username: string }) => void;
};

export function LoginForm({ onSuccess }: LoginFormProps) {
  const [username, setUsername] = useState("");
  const [loginError, setLoginError] = useState(false);

  const [getUser, { loading }] = useLazyQuery<LoginQuery>(GET_USER_BY_USERNAME);

  const [createUser] =
    useMutation<CreateUserMutation>(CREATE_USER);

  const handleLogin = async () => {
      if (!username.trim() || loading) return;
      setLoginError(false);

      try {
        const { data } = await getUser({
          variables: { username },
        });

        const user = data?.getUserByUsername;

        if (!user) {
          setLoginError(true);
          return;
        }

        const normalizedUser = {
          id: user.userId,
          username: user.username,
        };

        localStorage.setItem("user", JSON.stringify(normalizedUser));
        onSuccess(normalizedUser);

      } catch (err) {
        console.error("GraphQL Error:", err);
        setLoginError(true); 
      }
    };
  
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold mb-4">Login</h1>
      </div>

      <div className="space-y-4">
        <FormField
          label="Username"
          value={username}
          onChange={(val) => {
            setUsername(val);
            if (loginError) setLoginError(false);
          }}        
          placeholder="Enter username"
          id="username"
          required
        />
        {loginError && (
                <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-md">
                  User <strong>{username}</strong> not found.
                </div>
              )}
        <Button onClick={handleLogin} disabled={!username.trim() || loading} className="w-full">
          {loading ? "Logging in..." : "Login"}
        </Button>
      </div>
    </div> 
  );
}