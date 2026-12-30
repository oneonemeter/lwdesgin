import React, { FC, ButtonHTMLAttributes, AnchorHTMLAttributes } from "react";
import classNames from "classnames";
import styles from "./button.module.less";
export type ButtonType = "primary" | "default";

interface BaseButtonProps {
    className?: string;
    btnType?: ButtonType;
    children: React.ReactNode;
}

type NativeButtonProps = BaseButtonProps & ButtonHTMLAttributes<HTMLElement>;
type AnchorButtonProps = BaseButtonProps & AnchorHTMLAttributes<HTMLElement>;

export type ButtonProps = Partial<NativeButtonProps & AnchorButtonProps>;
export const Button: FC<ButtonProps> = (props) => {
    const {
        disabled = false,
        className,
        btnType = "default",
        children,
        ...restProps
    } = props;

    const classes = classNames("btn", className, {
        [styles.btn]: true,
        [styles[`btn-${btnType}`]]: btnType,
    });
    return (
        <button className={classes} disabled={disabled} {...restProps}>
            {children}
        </button>
    );
};
